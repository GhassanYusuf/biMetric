<?php

namespace App\Http\Controllers\Api;

use App\Services\Employees\EmployeeCompanies;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\Employee\StoreEmployeeRequest;
use App\Http\Requests\Api\Employee\UpdateEmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Models\Company;
use App\Models\Department;
use App\Models\Device;
use App\Models\Employee;
use App\Services\Attendance\AttendanceSummaryService;
use App\Services\Attendance\EmployeeReportService;
use App\Services\Devices\DeviceIdentityResolver;
use App\Services\Devices\DeviceUserSyncService;
use App\Services\Devices\EnrollmentOrchestratorService;
use App\Services\Employees\EmployeeCodeAllocator;
use App\Services\Employees\EmployeeDevicePropagator;
use App\Services\Employees\EmployeeMergeService;
use App\Services\Employees\EmployeeRosterQuery;
use App\Services\Employees\FingerprintPusher;
use App\Services\Employees\FingerprintVault;
use App\Services\Integration\EmployeeOffboarding;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Promoseven\Biometric\Exception\DeviceException;
use Promoseven\Biometric\Exception\UnsupportedCommandException;

class EmployeeController extends Controller
{
    /** The department and its ancestors, so the resource can name the company. */
    // 'companies': every company the person belongs to, for the multi-company badge and the form (2026-12-30).
    private const DEPARTMENT = ['company:id,name', 'department:id,name,company_id', 'companies'];

    /**
     * The device actions below run INLINE rather than through DeviceCommandBus,
     * because each is triggered by an operator standing at the terminal with the
     * employee and watching for the result — a queue receipt is useless to them.
     * The queued equivalents exist for automation and bulk work; see
     * DeviceEnrollmentController.
     */
    public function __construct(
        private readonly DeviceUserSyncService $users,
        private readonly EnrollmentOrchestratorService $enrollment,
        private readonly DeviceIdentityResolver $identity,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Employee::class);

        $employees = EmployeeRosterQuery::build($request)
            ->withCount('attendanceLogs')
            // `deviceMaps` answers "enrolled on which terminal?" — the flat
            // enrollment columns on employees cannot, once there is more than
            // one device.
            ->with([...self::DEPARTMENT, 'deviceMaps.device:id,name', 'accessLevels:id', ...self::copyRelations()])
            // The filters themselves live in EmployeeRosterQuery, shared with the
            // roster's PDF / Excel export so the file lists who the screen lists.
            ->paginate($this->perPage($request));

        return ApiResponse::success(
            EmployeeResource::collection($employees),
            'Employees retrieved.',
        );
    }

    /**
     * Page size for the roster list, bounded at both ends.
     *
     * The cap matters: this query eager-loads department, device maps, access
     * levels and every copy relation, so `?per_page=100000` would ask the server
     * to hydrate the entire company — and its relations — into one JSON
     * response. The roster is browsed page by page, so a large request buys the
     * caller nothing they could not simply page through.
     */
    private function perPage(Request $request): int
    {
        return min(max($request->integer('per_page', 25), 1), 200);
    }

    /**
     * Suggests the lowest unused employee code — the first gap in the numeric
     * codes already registered, or one past the highest when there is no gap.
     *
     * Gap-filling rather than always incrementing: codes get freed when people
     * leave, and the terminal keys attendance by this code, so reusing a free low
     * number keeps them short and typeable at the keypad.
     *
     * Only numeric codes are considered. Non-numeric ones (e.g. "TEMP-4") are
     * ignored rather than guessed at, so they never collide with a suggestion.
     */
    public function nextCode(): JsonResponse
    {
        $this->authorize('create', Employee::class);

        ['code' => $suggestion, 'taken' => $taken] = app(EmployeeCodeAllocator::class)->next();

        return ApiResponse::success(
            [
                'code' => (string) $suggestion,
                'taken_count' => $taken,
            ],
            "Next free employee code is {$suggestion}.",
        );
    }

    public function store(StoreEmployeeRequest $request): JsonResponse
    {
        $this->authorize('create', Employee::class);

        $data = $request->safe()->except(['photo', 'access_level_ids']);
        $this->guardTerminalRole($request, $data, null);

        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('employees', 'public');
        }

        $employee = DB::transaction(function () use ($request, $data) {
            $employee = Employee::create(\Illuminate\Support\Arr::except($data, ['other_companies']));
            $this->syncAccessLevels($request, $employee);
            $this->syncOtherCompanies($request, $employee);

            return $employee;
        });

        return ApiResponse::created(new EmployeeResource($employee->fresh()->load([...self::DEPARTMENT, 'accessLevels:id', ...self::copyRelations()])), 'Employee added.');
    }

    /**
     * One employee by Personnel ID (`employee_code`), the same answer as show() (owner,
     * 2026-10-22). Its own path because ids and codes are both numbers — see
     * Api\V1\EmployeeController::showByCode(). Exact match, tenant-scoped.
     */
    public function showByCode(string $code): JsonResponse
    {
        $employee = Employee::query()->where('employee_code', $code)->first();

        if ($employee === null) {
            return ApiResponse::error("No employee has Personnel ID {$code}.", [], 404);
        }

        return $this->show($employee);
    }

    public function show(Employee $employee): JsonResponse
    {
        $this->authorize('view', $employee);

        $employee->loadCount('attendanceLogs')->load([...self::DEPARTMENT, 'deviceMaps.device:id,name', ...self::copyRelations()]);

        return ApiResponse::success(new EmployeeResource($employee), 'Employee retrieved.');
    }

    public function update(UpdateEmployeeRequest $request, Employee $employee): JsonResponse
    {
        $this->authorize('update', $employee);

        $data = $request->safe()->except(['photo', 'access_level_ids']);
        $this->guardTerminalRole($request, $data, $employee);

        if ($request->hasFile('photo')) {
            if ($employee->photo_path) {
                Storage::disk('public')->delete($employee->photo_path);
            }
            $data['photo_path'] = $request->file('photo')->store('employees', 'public');
        }

        DB::transaction(function () use ($request, $employee, $data) {
            $employee->update(\Illuminate\Support\Arr::except($data, ['other_companies']));
            $this->syncAccessLevels($request, $employee);
            $this->syncOtherCompanies($request, $employee);
        });

        return ApiResponse::success(new EmployeeResource($employee->fresh()->load([...self::DEPARTMENT, 'accessLevels:id', ...self::copyRelations()])), 'Employee updated.');
    }

    /**
     * The stored-fingerprint slots for the resource, slim columns only (never the
     * ciphertext). Empty until the 2026_09_24_100000 migration has run, so the roster
     * keeps working on a database that has not been migrated yet — the resource then
     * simply omits `stored_fingerprint_slots`.
     *
     * @return array<int,string>
     */
    private static function copyRelations(): array
    {
        static $ready = null;
        $ready ??= Schema::hasColumn('biometric_templates', 'template_sha1');

        return $ready ? ['biometricTemplates:id,employee_id,finger_slot,template_sha1'] : [];
    }

    /**
     * The companies besides the main one (owner, 2026-12-30: one person at several places). Only when the form
     * sends `other_companies`: the main company stays company_id / department_id, and every membership is
     * rewritten (EmployeeCompanies::sync). An older client that does not send it leaves the extra companies alone.
     */
    private function syncOtherCompanies(Request $request, Employee $employee): void
    {
        if (! $request->has('other_companies')) {
            return;
        }
        $main = $employee->company_id ? [['company_id' => (int) $employee->company_id, 'department_id' => $employee->department_id]] : [];
        $others = collect($request->input('other_companies', []))
            ->filter(fn ($m) => ! empty($m['company_id']) && (int) $m['company_id'] !== (int) $employee->company_id)
            ->map(fn ($m) => ['company_id' => (int) $m['company_id'], 'department_id' => $m['department_id'] ?? null])
            ->values()->all();
        \App\Services\Employees\EmployeeCompanies::sync($employee, [...$main, ...$others], $employee->company_id ? (int) $employee->company_id : null);
    }

    /**
     * Access levels are stored in THIS DATABASE ONLY (2026-09-23) — nothing is
     * written to a C3 panel. Omitted means unchanged, so an older client that does
     * not know about the tab cannot wipe someone's levels by saving.
     */
    private function syncAccessLevels(Request $request, Employee $employee): void
    {
        if ($request->has('access_level_ids')) {
            $employee->accessLevels()->sync($request->validated('access_level_ids') ?? []);
        }
    }

    /**
     * Sets or replaces the photo on its own, so the JSON save keeps working as it did
     * — a file cannot ride a JSON PUT, and PHP does not parse multipart PUT bodies.
     * Stored in this app only; no terminal receives it.
     */
    public function uploadPhoto(Request $request, Employee $employee): JsonResponse
    {
        $this->authorize('update', $employee);

        $request->validate(['photo' => ['required', 'image', 'max:4096']]);

        if ($employee->photo_path) {
            Storage::disk('public')->delete($employee->photo_path);
        }
        $employee->forceFill(['photo_path' => $request->file('photo')->store('employees', 'public')])->save();

        return ApiResponse::success(new EmployeeResource($employee->fresh()->load([...self::DEPARTMENT, 'accessLevels:id'])), 'Photo saved.');
    }

    public function removePhoto(Employee $employee): JsonResponse
    {
        $this->authorize('update', $employee);

        if ($employee->photo_path) {
            Storage::disk('public')->delete($employee->photo_path);
            $employee->forceFill(['photo_path' => null])->save();
        }

        return ApiResponse::success(new EmployeeResource($employee->fresh()->load([...self::DEPARTMENT, 'accessLevels:id'])), 'Photo removed.');
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $this->authorize('delete', $employee);

        $employee->delete();

        return ApiResponse::success(null, 'Employee removed.');
    }

    /**
     * Delete, with the choice spelled out (owner, 2026-11-03: "if I click delete it asks me
     * whether to delete it from the system, or from the system and remove access from the
     * terminal, and whether to save their fingerprints"):
     *
     *   record      the record only. Their fingerprints and card keep working on every
     *               terminal (the DC-025 trap, offered knowingly).
     *   resign      off every terminal, record kept as resigned with its fingerprints,
     *               card and punches ("remove access, keep their fingerprints").
     *   everywhere  off every terminal, then the record is deleted, with its fingerprints
     *               and card ("remove access, do not keep them").
     *
     * Every terminal removal saves the card and fingers first (rule 19), whichever the
     * choice: if a terminal cannot be written, the record (and that copy) stays, inactive,
     * instead of half a person. With "everywhere" the copy then goes with the record.
     * Punches are kept in every case; deleted people's punches stay, attributed to nobody.
     */
    public function offboard(Request $request, Employee $employee, EmployeeOffboarding $offboarding): JsonResponse
    {
        $mode = $request->validate(['mode' => ['required', Rule::in(['record', 'resign', 'everywhere'])]])['mode'];
        $this->authorize($mode === 'resign' ? 'update' : 'delete', $employee);
        $name = $employee->name;

        $outcome = $this->offboardOne($employee, $mode, $offboarding);

        if ($mode === 'record') {
            return ApiResponse::success(['deleted' => true], "{$name} deleted from the system. Their access on the terminals is unchanged.");
        }

        if ($mode === 'resign') {
            return ApiResponse::success(
                ['deleted' => false] + $this->offboardSummary($outcome['result']),
                $this->offboardMessage("{$name} is marked resigned and kept with their fingerprints, card and punches.", $outcome['result']),
            );
        }

        if ($outcome['deleted']) {
            return ApiResponse::success(['deleted' => true], "{$name} deleted from the system. They were on no terminal.");
        }

        return ApiResponse::success(
            ['deleted' => false] + $this->offboardSummary($outcome['result']),
            $this->offboardMessage("{$name} is inactive now and will be deleted once every terminal confirms the removal.", $outcome['result']),
        );
    }

    /**
     * Delete several at once, ticked on the Employees screen (owner, 2026-11-15: "multiple select
     * by tick to delete"). The same three choices as offboard(), applied to each person through the
     * same offboardOne(), so a bulk delete cannot do anything a single one would not: every terminal
     * removal still saves card and fingers first (rule 19), and a terminal that cannot be written
     * leaves that person inactive, never half-removed. Permission is checked per person; one refused
     * or missing is reported and the rest go ahead. Capped at 200 (each terminal removal is a queued
     * device command, rule 11).
     */
    public function bulkOffboard(Request $request, EmployeeOffboarding $offboarding): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'distinct'],
            'mode' => ['required', Rule::in(['record', 'resign', 'everywhere'])],
        ]);
        $mode = $data['mode'];
        $ability = $mode === 'resign' ? 'update' : 'delete';

        // The tenant and company scopes apply: an id the operator cannot see is "not found".
        $employees = Employee::query()->whereIn('id', $data['ids'])->get()->keyBy('id');
        $counts = ['deleted' => 0, 'resigned' => 0, 'pending' => 0, 'record_only' => 0, 'kept_inactive' => 0];
        $refused = [];
        $failed = [];
        // Taken off their terminals together, one job per terminal (2026-11-16, "faster bulk delete").
        $toTakeOff = [];
        $deleteAfter = [];

        foreach ($data['ids'] as $id) {
            $employee = $employees->get($id);
            if ($employee === null) {
                $refused[] = "#{$id} (not found)";

                continue;
            }
            if ($request->user()->cannot($ability, $employee)) {
                $refused[] = $employee->name;

                continue;
            }
            try {
                if ($mode === 'record') {
                    $this->offboardOne($employee, 'record', $offboarding);
                    $counts['record_only']++;
                } elseif ($mode === 'resign') {
                    if (! $employee->isResigned()) {
                        $employee->forceFill(['resigned_at' => now(config('attendance.timezone'))->toDateString()])->save();
                    }
                    $counts['resigned']++;
                    $toTakeOff[] = $employee;
                } elseif (! $employee->deviceMaps()->whereNull('valid_to')->exists()) {
                    $employee->delete(); // on no terminal at all — nothing to clean up
                    $counts['deleted']++;
                } else {
                    // Off the door list until the terminals confirm, as a single delete does.
                    $employee->forceFill(['is_active' => false])->save();
                    $deleteAfter[$employee->id] = (string) \Illuminate\Support\Str::uuid();
                    $toTakeOff[] = $employee;
                }
            } catch (\Throwable $e) {
                report($e);
                $failed[] = $employee->name;
            }
        }

        $jobs = 0;
        $skipped = [];
        if ($toTakeOff !== []) {
            $queued = $offboarding->takeManyOffTerminals($toTakeOff, $deleteAfter);
            $jobs = count($queued['commands']);
            $skipped = $queued['skipped'];
            foreach (array_keys($deleteAfter) as $id) {
                in_array($id, $queued['queued_for'], true) ? $counts['pending']++ : $counts['kept_inactive']++;
            }
        }

        return ApiResponse::success(
            $counts + [
                'device_commands' => $jobs,
                'skipped_devices' => array_map(fn ($n, $r) => ['device_name' => $n, 'reason' => $r], array_keys($skipped), $skipped),
                'refused' => $refused,
                'failed' => $failed,
            ],
            $this->bulkOffboardMessage($counts, $jobs, $skipped, $refused, $failed),
        );
    }

    /**
     * Gives or removes terminal access for the ticked people (owner, 2026-12-31: "give bulk access or remove").
     *
     *   give    one queued PROPAGATE_EMPLOYEE per person per terminal: the same push as the employee screen's
     *           (user ID, name, card, fingers put back, read back), on the interactive lane.
     *   remove  one queued REMOVE_USERS per terminal for the people on it (batches of 60): the same removal as
     *           everywhere else, so each person's card and fingerprints are saved into the system before they
     *           are deleted from the terminal (rule 19). Records stay; only the terminals change.
     *
     * Permission per person (pushToDevice). A resigned person, or one whose valid period has ended, is never
     * given access. A terminal that cannot take writes is reported, not tried. At most 500 people, 20 terminals.
     */
    public function bulkTerminals(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
            'device_ids' => ['required', 'array', 'min:1', 'max:20'],
            'device_ids.*' => ['integer', 'distinct'],
            'action' => ['required', 'in:give,remove'],
            // The employee code (CPR) as the terminal user ID, as the single push offers (owner, 2026-12-31:
            // the first bulk run gave 25, 26, 28… instead). Default yes; renumbers in place where already on.
            'to_employee_code' => ['sometimes', 'boolean'],
        ]);
        $toCode = (bool) ($data['to_employee_code'] ?? true);

        $devices = Device::query()->whereIn('id', $data['device_ids'])->orderBy('name')->get();
        if ($devices->isEmpty()) {
            return ApiResponse::error('None of those terminals exist here.', ['device_ids' => ['Unknown terminal.']], 422);
        }
        $employees = Employee::query()->whereIn('id', $data['ids'])->get();
        $allowed = $employees->filter(fn (Employee $e) => $request->user()->can('pushToDevice', $e));
        $refused = $employees->diffKeys($allowed)->pluck('name')->values()->all();

        $skippedTerminals = [];
        foreach ($devices as $d) {
            if ($why = $d->userWriteRefusal()) {
                $skippedTerminals[$d->name] = $why;
            }
        }
        $writable = $devices->reject(fn (Device $d) => isset($skippedTerminals[$d->name]));
        $bus = app(\App\Services\Devices\DeviceCommandBus::class);
        $queued = 0;
        $notGiven = [];
        $commandIds = [];

        if ($data['action'] === 'give') {
            $give = [];
            foreach ($allowed as $employee) {
                if ($employee->accessEndedReason()) {
                    $notGiven[] = $employee->name;

                    continue;
                }
                $give[] = (int) $employee->id;
            }
            // ONE command per terminal per batch of 20, working through the list (DeviceCommandHandler): one per
            // person queued them behind each other and the later ones ran out of attempts (2026-12-31).
            // 20 × ~70 s stays inside the job's 30-minute timeout.
            foreach ($writable as $device) {
                foreach (array_chunk($give, 20) as $chunk) {
                    $commandIds[] = $bus->dispatch($device, \App\Models\DeviceCommand::PROPAGATE_EMPLOYEE, [
                        'employee_ids' => $chunk, 'to_employee_code' => $toCode, 'apply_role' => false,
                    ], 1)->id;
                    $queued += count($chunk);
                }
            }
            $message = $writable->isEmpty() ? 'No terminal chosen can be written.' : sprintf('Giving %d %s access to %s: %d push%s queued.', $allowed->count() - count($notGiven),
                $allowed->count() - count($notGiven) === 1 ? 'person' : 'people', $writable->pluck('name')->join(', ', ' and '),
                $queued, $queued === 1 ? '' : 'es');
        } else {
            $ids = $allowed->pluck('id')->map(fn ($i) => (int) $i)->all();
            foreach ($writable as $device) {
                $on = \App\Models\EmployeeDeviceMap::query()->where('device_id', $device->id)->whereNull('valid_to')
                    ->whereIn('employee_id', $ids)->pluck('employee_id')->map(fn ($i) => (int) $i)->unique()->values();
                foreach ($on->chunk(\App\Services\Integration\EmployeeOffboarding::BATCH_SIZE) as $chunk) {
                    $commandIds[] = $bus->dispatch($device, \App\Models\DeviceCommand::REMOVE_USERS, [
                        'employees' => $chunk->map(fn ($id) => ['id' => $id])->values()->all(),
                    ])->id;
                    $queued += $chunk->count();
                }
            }
            $message = $writable->isEmpty() ? 'No terminal chosen can be written.' : ($queued === 0
                ? 'None of them is on '.$writable->pluck('name')->join(', ', ' or ').'.'
                : sprintf('Removing access: %d removal%s queued on %s. Cards and fingerprints are saved to the system first.',
                    $queued, $queued === 1 ? '' : 's', $writable->pluck('name')->join(', ', ' and ')));
        }

        if ($skippedTerminals) {
            $message .= ' Not written: '.collect($skippedTerminals)->map(fn ($why, $name) => "{$name} ({$why})")->join('; ').'.';
        }
        if ($notGiven) {
            $message .= ' Kept off terminals (resigned or access ended): '.implode(', ', $notGiven).'.';
        }
        if ($refused) {
            $message .= ' No permission for: '.implode(', ', $refused).'.';
        }

        // A batch the screen can follow with a progress bar (2026-12-31: "I was not able to tell if it is finished").
        $batch = (string) \Illuminate\Support\Str::uuid();
        \Illuminate\Support\Facades\Cache::put("bulk-terminals:{$batch}", [
            'user_id' => $request->user()->id, 'action' => $data['action'], 'commands' => $commandIds,
        ], now()->addDay());

        return ApiResponse::success([
            'batch' => $commandIds === [] ? null : $batch,
            'queued' => $queued,
            'skipped_terminals' => $skippedTerminals,
            'not_given' => $notGiven,
            'refused' => $refused,
        ], $message);
    }

    /**
     * Progress of a bulk give / remove (2026-12-31): people done out of people asked for, across every terminal,
     * who is being written now, and when all is finished the outcome per terminal. Only the user who started it.
     */
    public function bulkTerminalsStatus(Request $request, string $batch): JsonResponse
    {
        $entry = \Illuminate\Support\Facades\Cache::get("bulk-terminals:{$batch}");
        if (! is_array($entry) || (int) $entry['user_id'] !== (int) $request->user()->id) {
            return ApiResponse::error('That bulk change is not known (it may be more than a day old).', [], 404);
        }
        $commands = \App\Models\DeviceCommand::query()->with('device:id,name')->whereIn('id', $entry['commands'])->orderBy('id')->get();
        $total = 0;
        $done = 0;
        $current = [];
        $lines = [];
        $failed = 0;
        foreach ($commands as $c) {
            $people = count($c->payload['employee_ids'] ?? $c->payload['employees'] ?? []);
            $total += $people;
            $device = $c->device?->name ?? "Terminal {$c->device_id}";
            if ($c->isFinished()) {
                $done += $people;
                $lines[] = $c->message ?: "{$device}: {$c->status}.";
                $states = $c->raw_response['states'] ?? null;
                $failed += is_array($states) ? count($states['failed'] ?? []) : ($c->status === \App\Models\DeviceCommand::STATUS_SUCCEEDED ? count($c->raw_response['refused'] ?? []) : $people);

                continue;
            }
            $p = \Illuminate\Support\Facades\Cache::get("command-progress:{$c->id}");
            $done += min($people, (int) ($p['done'] ?? 0));
            if ($c->status === \App\Models\DeviceCommand::STATUS_RUNNING) {
                $current[] = ['device' => $device, 'name' => $p['current'] ?? null];
            }
        }
        $finished = $commands->every(fn ($c) => $c->isFinished());

        return ApiResponse::success([
            'action' => $entry['action'],
            'done' => $finished,
            'people_done' => $done,
            'people_total' => $total,
            'current' => $current,
            'failed' => $failed,
        ], $finished ? implode(' ', $lines) : "{$done} of {$total} done.");
    }

    /**
     * Move the ticked employees to a company, and optionally a department in it (owner, 2026-11-16:
     * "select employees and move either from company to department by multi select or from company
     * to company with the ability to select the department"). One call covers both: the same
     * company with a department is a move between departments; another company is a move between
     * companies, into one of its departments or directly under it.
     *
     * The company is looked up through the company scope, so a user limited to some companies
     * cannot move anyone into one they cannot see; the department must belong to it. Each person
     * is saved on their own, so the audit log records every move with before and after values, and
     * permission is checked per person. Terminals are not touched: company and department live in
     * the system only. At most 500.
     */
    public function bulkMove(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
            'company_id' => ['required', 'integer'],
            'department_id' => ['nullable', 'integer'],
            /*
             * Since 2026-12-31 (owner: "bulk adding someone to a second company or change the main company"):
             *   main    the company becomes their MAIN one (the old behaviour of Move); keep_old keeps the
             *           company they leave as another company, otherwise they leave it
             *   add     they also work at this company; the main one is not touched
             *   remove  they no longer work at this company; refused for anyone whose MAIN company it is
             */
            'mode' => ['sometimes', 'in:main,add,remove'],
            'keep_old' => ['sometimes', 'boolean'],
        ]);
        $mode = $data['mode'] ?? 'main';
        $keepOld = (bool) ($data['keep_old'] ?? false);

        $company = Company::query()->find($data['company_id']);
        if ($company === null) {
            return ApiResponse::error('Choose a company you can see.', ['company_id' => ['Choose a company you can see.']], 422);
        }
        $department = null;
        if (! empty($data['department_id']) && $mode !== 'remove') {
            $department = Department::query()->where('company_id', $company->id)->find($data['department_id']);
            if ($department === null) {
                return ApiResponse::error("That department is not in {$company->name}.", ['department_id' => ["That department is not in {$company->name}."]], 422);
            }
        }
        $where = $department ? "{$company->name} › {$department->name}" : $company->name;

        $employees = Employee::query()->whereIn('id', $data['ids'])->get()->keyBy('id');
        $memberships = DB::table('company_employee')->whereIn('employee_id', $employees->keys())
            ->orderByDesc('is_primary')->orderBy('id')->get()->groupBy('employee_id');
        $moved = 0;
        $already = 0;
        $refused = [];
        $isMain = [];

        foreach ($data['ids'] as $id) {
            $employee = $employees->get($id);
            if ($employee === null) {
                $refused[] = "#{$id} (not found)";

                continue;
            }
            if ($request->user()->cannot('update', $employee)) {
                $refused[] = $employee->name;

                continue;
            }
            // Their companies now, main first; a person written before memberships existed has only the column.
            $current = collect($memberships->get($id, []))->map(fn ($m) => ['company_id' => (int) $m->company_id, 'department_id' => $m->department_id === null ? null : (int) $m->department_id])->values()->all();
            if ($current === [] && $employee->company_id !== null) {
                $current = [['company_id' => (int) $employee->company_id, 'department_id' => $employee->department_id === null ? null : (int) $employee->department_id]];
            }
            $mainId = $current[0]['company_id'] ?? null;
            $mine = collect($current)->firstWhere('company_id', $company->id);
            $others = array_values(array_filter($current, fn ($m) => $m['company_id'] !== $company->id));

            if ($mode === 'main') {
                if ($mainId === $company->id && ($mine['department_id'] ?? null) === $department?->id) {
                    $already++;

                    continue;
                }
                $rest = $keepOld ? $others : array_values(array_filter($others, fn ($m) => $m['company_id'] !== $mainId));
                $next = [['company_id' => $company->id, 'department_id' => $department?->id], ...$rest];
            } elseif ($mode === 'add') {
                if ($mine !== null && ($department === null || $mine['department_id'] === $department->id)) {
                    $already++;

                    continue;
                }
                $next = $mine !== null
                    ? array_map(fn ($m) => $m['company_id'] === $company->id ? ['company_id' => $company->id, 'department_id' => $department->id] : $m, $current)
                    : [...$current, ['company_id' => $company->id, 'department_id' => $department?->id]];
            } else {
                if ($mine === null) {
                    $already++;

                    continue;
                }
                if ($mainId === $company->id) {
                    $isMain[] = $employee->name;

                    continue;
                }
                $next = $others;
            }

            // One write path for every membership change (EmployeeCompanies): the main company is mirrored onto
            // the employee row and audited, and open pages refresh (rule 18).
            EmployeeCompanies::sync($employee, $next, $next[0]['company_id'] ?? null);
            $moved++;
        }

        $n = fn (int $c) => $c.' '.($c === 1 ? 'employee' : 'employees');
        $parts = [];
        if ($moved > 0) {
            $parts[] = match ($mode) {
                'add' => "{$n($moved)} now also work at {$where}.",
                'remove' => "{$n($moved)} no longer at {$company->name}.",
                default => "{$n($moved)} now have {$where} as their main company".($keepOld ? ', keeping the old one as another company.' : '.'),
            };
        }
        if ($already > 0) {
            $parts[] = $mode === 'remove' ? "{$n($already)} were not at {$company->name}." : "{$n($already)} already there.";
        }
        if ($isMain !== []) {
            $parts[] = "{$company->name} is the main company of ".implode(', ', array_slice($isMain, 0, 10)).(count($isMain) > 10 ? ' and '.(count($isMain) - 10).' more' : '').': change their main company first.';
        }
        if ($refused !== []) {
            $parts[] = 'Not allowed or not found: '.implode(', ', array_slice($refused, 0, 10)).(count($refused) > 10 ? ' and '.(count($refused) - 10).' more' : '').'.';
        }

        return ApiResponse::success(
            ['moved' => $moved, 'already' => $already, 'refused' => $refused, 'is_main' => $isMain, 'to' => $where],
            $parts === [] ? 'Nobody was changed.' : implode(' ', $parts),
        );
    }

    /**
     * One person through one of the three choices. Shared by offboard() and bulkOffboard().
     *
     * @return array{deleted:bool, result:array{commands:list<mixed>, skipped:list<array{device_name:string,reason:string}>}}
     */
    private function offboardOne(Employee $employee, string $mode, EmployeeOffboarding $offboarding): array
    {
        if ($mode === 'record') {
            $offboarding->remove($employee, fromDevices: false);

            return ['deleted' => true, 'result' => ['commands' => [], 'skipped' => []]];
        }

        if ($mode === 'resign') {
            if (! $employee->isResigned()) {
                $employee->forceFill(['resigned_at' => now(config('attendance.timezone'))->toDateString()])->save();
            }

            return ['deleted' => false, 'result' => $offboarding->takeOffTerminals($employee)];
        }

        $result = $offboarding->remove($employee, fromDevices: true);

        return ['deleted' => $result['deleted'], 'result' => $result];
    }

    /** @param array<string,string> $skipped device name => reason */
    private function bulkOffboardMessage(array $counts, int $commands, array $skipped, array $refused, array $failed): string
    {
        $n = fn (int $c, string $one, string $many) => $c.' '.($c === 1 ? $one : $many);
        $parts = [];
        if ($counts['record_only'] > 0) {
            $parts[] = $n($counts['record_only'], 'employee', 'employees').' deleted from the system; their access on the terminals is unchanged.';
        }
        if ($counts['deleted'] > 0) {
            $parts[] = $n($counts['deleted'], 'employee', 'employees').' deleted (on no terminal).';
        }
        if ($counts['pending'] > 0) {
            $parts[] = $n($counts['pending'], 'employee is', 'employees are').' inactive now and will be deleted once every terminal confirms the removal.';
        }
        if ($counts['resigned'] > 0) {
            $parts[] = $n($counts['resigned'], 'employee', 'employees').' marked resigned and kept with fingerprints, card and punches.';
        }
        if ($counts['kept_inactive'] > 0) {
            $parts[] = $n($counts['kept_inactive'], 'employee is', 'employees are').' kept, inactive: their terminals cannot be written from here.';
        }
        if ($commands > 0) {
            $parts[] = 'Taking them off the terminals now: '.$n($commands, 'job', 'jobs').', one per terminal, each reading it once (card and fingerprints saved first).';
        }
        if ($skipped !== []) {
            $parts[] = 'Not removed from '.implode(', ', array_map(fn ($d, $r) => "{$d} ({$r})", array_keys($skipped), $skipped)).'.';
        }
        if ($refused !== []) {
            $parts[] = 'Not allowed or not found: '.implode(', ', array_slice($refused, 0, 10)).(count($refused) > 10 ? ' and '.(count($refused) - 10).' more' : '').'.';
        }
        if ($failed !== []) {
            $parts[] = 'Failed: '.implode(', ', array_slice($failed, 0, 10)).(count($failed) > 10 ? ' and '.(count($failed) - 10).' more' : '').'.';
        }

        return $parts === [] ? 'Nobody was changed.' : implode(' ', $parts);
    }

    /** @param array{commands:list<mixed>, skipped:list<array{device_name:string,reason:string}>} $result */
    private function offboardSummary(array $result): array
    {
        return [
            'device_commands' => count($result['commands']),
            'skipped_devices' => array_map(fn ($s) => ['device_name' => $s['device_name'], 'reason' => $s['reason']], $result['skipped']),
        ];
    }

    private function offboardMessage(string $lead, array $result): string
    {
        $n = count($result['commands']);
        $parts = [$lead];
        if ($n > 0) {
            $parts[] = sprintf('Removing them from %d terminal%s now (card and fingerprints saved first).', $n, $n === 1 ? '' : 's');
        }
        if ($result['skipped'] !== []) {
            $parts[] = 'Not removed from '.implode(', ', array_map(fn ($s) => "{$s['device_name']} ({$s['reason']})", $result['skipped'])).'.';
        }

        return implode(' ', $parts);
    }

    /** Per-day attendance breakdown + payroll hours for one employee. */
    public function attendanceSummary(Request $request, Employee $employee, AttendanceSummaryService $summary): JsonResponse
    {
        $this->authorize('view', $employee);

        $validated = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $data = $summary->summary($employee, $validated['from'] ?? null, $validated['to'] ?? null);

        return ApiResponse::success($data, 'Attendance summary generated.');
    }

    /**
     * The employee report screen's data (2026-09-27): one period plus the one before
     * it, and the last year for the calendar. Read-only; see EmployeeReportService.
     */
    public function report(Request $request, Employee $employee, EmployeeReportService $reports): JsonResponse
    {
        $this->authorize('view', $employee);

        $validated = $request->validate([
            'period' => ['nullable', 'integer', 'in:'.implode(',', EmployeeReportService::PERIODS)],
            'to' => ['nullable', 'date'],
        ]);

        return ApiResponse::success(
            $reports->report($employee, (int) ($validated['period'] ?? 30), $validated['to'] ?? null),
            'Employee report generated.',
        );
    }

    /**
     * Writes this employee onto SEVERAL terminals, IMMEDIATELY.
     *
     * The counterpart to saving them. `update()` deliberately still only touches the
     * database — a name correction is not a hardware operation and must not silently
     * become one — so the screen calls this straight afterwards with the terminals
     * the operator chose.
     *
     * QUEUED SINCE 2026-12-28 (owner, DC-056) when the screen sends `queue`, which it always does: see below.
     * The synchronous path stays for any other caller.
     *
     * SYNCHRONOUS BY INSTRUCTION (2026-09-15). Rule 11 queues device writes, and its
     * reasons hold: retries, audit rows, no request timeout. What a queue cannot give
     * is an answer while the operator is standing at the screen, and that is the whole
     * point of pressing Push. The time limit is raised because this now waits on
     * hardware; the propagator attempts every device in its own try, so one
     * unreachable terminal cannot cancel the writes to the others.
     *
     * The response separates written / skipped / failed rather than a pass-fail, and
     * the message says all three. A partial result is the normal case here — two of
     * this estate's six terminals are C3 panels that cannot write users at all — and
     * a sentence naming only the successes would be a lie by omission.
     */
    public function propagate(Request $request, Employee $employee, EmployeeDevicePropagator $propagator): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        // A resigned employee is kept off the terminals (2026-10-12), and so is one whose valid
        // period has ended (2026-11-17).
        if ($reason = $employee->accessEndedReason()) {
            return ApiResponse::error($reason, [], 409);
        }

        $data = $request->validate([
            'device_ids' => ['required', 'array', 'min:1'],
            /*
             * Existence is checked against the tenant-scoped model below rather than
             * with Rule::exists: `devices` carries a tenant scope, and a bare exists
             * rule would confirm another company's terminal id as valid.
             */
            'device_ids.*' => ['integer'],
            // Also make each terminal's user ID equal the employee code. Explicit, never
            // implied by a push: it changes the number attendance is recorded under.
            'to_employee_code' => ['sometimes', 'boolean'],
            // Apply the Device role too (2026-10-20). Sent only when the save changed it.
            'apply_role' => ['sometimes', 'boolean'],
            // Queue it and answer at once (2026-12-28, DC-056); the screen then asks propagationStatus().
            'queue' => ['sometimes', 'boolean'],
        ]);

        $devices = Device::query()->whereIn('id', $data['device_ids'])->orderBy('name')->get();

        if ($devices->isEmpty()) {
            return ApiResponse::error('None of those terminals exist here.', ['device_ids' => ['Unknown device.']], 422);
        }

        /*
         * QUEUED (owner, 2026-12-28, DC-056). Run inside the request, a move to a CPR on City One took ~107 s
         * and Cloudflare cut the browser at 100 s with a 524 while PHP finished the job. Now one
         * PROPAGATE_EMPLOYEE command per terminal: the per-terminal lock lines it up behind any sync on the
         * same terminal, the row is audited, and the screen still gets its answer by asking until all are done.
         * max_attempts 1: a push is not retried behind the operator's back.
         */
        if ($request->boolean('queue')) {
            $bus = app(\App\Services\Devices\DeviceCommandBus::class);
            $ids = $devices->map(fn (Device $d) => $bus->dispatch($d, \App\Models\DeviceCommand::PROPAGATE_EMPLOYEE, [
                'employee_id' => $employee->id,
                'to_employee_code' => (bool) ($data['to_employee_code'] ?? false),
                'apply_role' => (bool) ($data['apply_role'] ?? false),
            ], 1)->id)->values()->all();
            $batch = (string) \Illuminate\Support\Str::uuid();
            \Illuminate\Support\Facades\Cache::put("propagate:{$batch}", ['employee_id' => $employee->id, 'commands' => $ids], now()->addDay());

            return ApiResponse::success(['batch' => $batch, 'commands' => $ids], 'Writing to the terminals in the background.', [], 202);
        }

        // Each device is a session, a read and a write. Four of them on a remote
        // terminal outlive the default limit, and timing out mid-write is the one
        // outcome worth paying to avoid.
        set_time_limit(180);

        $result = $propagator->push($employee, $devices, (bool) ($data['to_employee_code'] ?? false), (bool) ($data['apply_role'] ?? false));

        return ApiResponse::success($result, $this->describePropagation($employee, $result));
    }

    /**
     * Where a queued push stands (2026-12-28, DC-056): `done: false` with how many terminals are still queued or
     * running, then `done: true` with the same written / skipped / failed the synchronous push returned, and its
     * sentence. A command that threw (unreachable terminal, lost job) counts as failed with its own message.
     */
    public function propagationStatus(Employee $employee, string $batch): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        $entry = \Illuminate\Support\Facades\Cache::get("propagate:{$batch}");
        if (! is_array($entry) || (int) $entry['employee_id'] !== (int) $employee->id) {
            return ApiResponse::error('That push is not known (it may be more than a day old).', [], 404);
        }

        $commands = \App\Models\DeviceCommand::query()->with('device:id,name')->whereIn('id', $entry['commands'])->get();
        $open = $commands->filter(fn ($c) => ! $c->isFinished());
        if ($open->isNotEmpty()) {
            return ApiResponse::success([
                'done' => false,
                'pending' => $open->count(),
                'running' => $open->where('status', \App\Models\DeviceCommand::STATUS_RUNNING)->count(),
            ], 'Still writing to the terminals.');
        }

        $result = ['written' => [], 'skipped' => [], 'failed' => []];
        foreach ($commands as $c) {
            $p = $c->raw_response['propagation'] ?? null;
            if (is_array($p)) {
                foreach (['written', 'skipped', 'failed'] as $k) {
                    array_push($result[$k], ...($p[$k] ?? []));
                }
                continue;
            }
            $result['failed'][] = [
                'device_id' => $c->device_id,
                'device_name' => $c->device?->name ?? "Terminal {$c->device_id}",
                'error' => $c->message ?: 'The terminal could not be reached.',
            ];
        }

        return ApiResponse::success(['done' => true] + $result, $this->describePropagation($employee->fresh(), $result));
    }

    /**
     * One sentence covering all three outcomes, because a partial result is the
     * normal case and a message mentioning only the successes would mislead.
     *
     * @param  array{written:list<array<string,mixed>>, skipped:list<array<string,mixed>>, failed:list<array<string,mixed>>}  $result
     */
    private function describePropagation(Employee $employee, array $result): string
    {
        $written = count($result['written']);

        $sentence = $written === 0
            ? "{$employee->name} was not written to any terminal."
            : sprintf(
                'Wrote %s to %d terminal%s: %s.',
                $employee->name,
                $written,
                $written === 1 ? '' : 's',
                implode(', ', array_column($result['written'], 'device_name')),
            );

        // Failures first: they are the half somebody has to act on.
        if ($result['failed'] !== []) {
            $sentence .= ' FAILED on '.implode('; ', array_map(
                fn (array $f) => "{$f['device_name']} — {$f['error']}",
                $result['failed'],
            )).'.';
        }

        if ($result['skipped'] !== []) {
            $sentence .= ' Skipped '.implode('; ', array_map(
                fn (array $s) => "{$s['device_name']} — {$s['reason']}",
                $result['skipped'],
            )).'.';
        }

        return $sentence;
    }

    /**
     * Folds duplicate employment records into one.
     *
     * WHY THIS IS MANUAL. `DuplicateEmployeeFinder` catches the import artefact — the
     * same name at the SAME PIN on several terminals — and that is the only shape it
     * can be sure about. The commoner human case is one person enrolled under
     * DIFFERENT pins on different devices, which no evidence in this system can
     * distinguish from two colleagues who share a name. Only somebody who knows the
     * people can say, so the endpoint takes their decision and does not second-guess
     * it.
     *
     * NO DEVICE IS CONTACTED. Each terminal keeps its own user, PIN, fingerprints and
     * card exactly as they are; what moves is which employee row those per-device
     * mappings point at. That is what makes it safe to run against terminals that are
     * read-only or unadopted, and why a wrong merge destroys no enrollment.
     *
     * IT IS NOT UNDOABLE from inside the app — the folded rows are deleted and their
     * attendance now points elsewhere. Authorised as `delete`, because that is what it
     * ultimately does to the records being folded in.
     */
    public function merge(Request $request, EmployeeMergeService $merge): JsonResponse
    {
        $data = $request->validate([
            'keep_id' => ['required', 'integer'],
            'merge_ids' => ['required', 'array', 'min:1'],
            'merge_ids.*' => ['integer'],
        ]);

        // Resolved through the tenant-scoped model, so another company's employee id
        // cannot be named here — the service refuses a cross-tenant merge as well,
        // but this refuses it before anything is loaded.
        $keeper = Employee::findOrFail($data['keep_id']);
        $folded = Employee::whereIn('id', array_diff($data['merge_ids'], [$keeper->id]))->get();

        $this->authorize('update', $keeper);

        foreach ($folded as $employee) {
            $this->authorize('delete', $employee);
        }

        if ($folded->isEmpty()) {
            return ApiResponse::error(
                'Nothing to merge — pick at least one other record.',
                ['merge_ids' => ['No other employee was named.']],
                422,
            );
        }

        $result = $merge->merge($keeper->id, $folded->pluck('id')->all(), $request->user()?->id);

        $moved = ($result['rows']['attendance_logs'] ?? 0);

        return ApiResponse::success(
            $result + ['keep' => new EmployeeResource($keeper->fresh()->loadCount('attendanceLogs')->load('deviceMaps.device'))],
            sprintf(
                'Merged %d record%s into %s. %s punch%s and %d terminal mapping%s now belong to them.',
                $result['merged'],
                $result['merged'] === 1 ? '' : 's',
                $keeper->name,
                number_format($moved),
                $moved === 1 ? '' : 'es',
                $result['rows']['employee_device_maps'] ?? 0,
                ($result['rows']['employee_device_maps'] ?? 0) === 1 ? '' : 's',
            ),
        );
    }

    public function pushToDevice(Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        // A resigned employee is kept off the terminals (2026-10-12), and so is one whose valid
        // period has ended (2026-11-17).
        if ($reason = $employee->accessEndedReason()) {
            return ApiResponse::error($reason, [], 409);
        }

        if ($refusal = $device->userWriteRefusal()) {
            return ApiResponse::error("Cannot write to {$device->name}: {$refusal}.", ['device_id' => [$refusal]], 422);
        }

        try {
            // A first push here needs a user ID there; pushEmployee() refuses to invent one.
            $this->identity->claimForPush($device, $employee);

            $result = $this->users->pushEmployee($device, $employee);

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Failed to push to device: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Administrator or normal user on one terminal (2026-10-18). Synchronous like the
     * other per-terminal writes on this screen — one user record, read back — so the
     * operator sees the confirmed result on the button they pressed.
     */
    public function setDevicePrivilege(Request $request, Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('setTerminalAdmin', $employee);

        $data = $request->validate(['admin' => ['required', 'boolean']]);

        try {
            $result = $this->users->setPrivilege($device, $employee, (bool) $data['admin']);

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not change the privilege: {$e->getMessage()}", [], 502);
        } catch (\DomainException $e) {
            return ApiResponse::error($e->getMessage(), [], 409);
        }
    }

    public function removeFromDevice(Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        try {
            $result = $this->users->removeEmployee($device, $employee);

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Failed to remove from device: {$e->getMessage()}", [], 502);
        } catch (\DomainException $e) {
            // Refused on purpose — e.g. their fingerprints could not be saved first.
            return ApiResponse::error($e->getMessage(), [], 409);
        }
    }

    /**
     * Frees a user ID held on the terminal by a record no employee is linked to, and
     * gives it to this employee (DeviceUserSyncService::releaseUnlinkedNumber). The
     * button on a red "already in use" push row; the record and its fingerprints are
     * saved before anything is deleted. Synchronous like the push it unblocks.
     */
    public function releaseNumber(Request $request, Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        $data = $request->validate([
            'device_user_id' => ['required', 'string', 'max:24'],
            // The operator says the record IS this employee: its fingers and punches
            // become theirs before it is removed (2026-10-11, "ali-it" was Ali).
            'same_person' => ['sometimes', 'boolean'],
        ]);

        set_time_limit(120);

        try {
            $result = $this->users->releaseUnlinkedNumber($device, $data['device_user_id'], $employee, (bool) ($data['same_person'] ?? false));

            return ApiResponse::success(['snapshot' => $result['snapshot']], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not free the number on {$device->name}: {$e->getMessage()}", [], 502);
        } catch (\DomainException $e) {
            return ApiResponse::error($e->getMessage(), [], 409);
        }
    }

    /**
     * Reads this employee's fingerprints from the terminals they are on INTO THE
     * SYSTEM (FingerprintVault), and nothing else (owner's request, 2026-09-24).
     * Read-only on the terminals; one row per terminal in the reply.
     */
    public function readFingerprints(Request $request, Employee $employee, FingerprintVault $vault): JsonResponse
    {
        $this->authorize('enrollFingerprint', $employee);

        $data = $request->validate([
            'device_ids' => ['sometimes', 'array'],
            'device_ids.*' => ['integer'],
        ]);

        set_time_limit(120);

        try {
            $rows = $vault->captureEmployee($employee, $data['device_ids'] ?? null);
        } catch (\DomainException $e) {
            return ApiResponse::error($e->getMessage(), [], 503);
        }

        $read = array_filter($rows, fn ($r) => $r['status'] === 'read');
        $slots = collect($read)->flatMap(fn ($r) => $r['slots'])->unique()->count();
        $message = $rows === []
            ? "{$employee->name} is not on any terminal, so there is nothing to read."
            : "Read {$employee->name}'s fingerprints from ".count($read).' of '.count($rows)
                ." terminal(s): {$slots} finger(s) now stored in the system.";

        return ApiResponse::success([
            'terminals' => $rows,
            'stored_fingerprint_slots' => $vault->storedSlots($employee->id),
        ], $message);
    }

    /**
     * Writes this employee's stored fingerprints to terminals they are on where those
     * fingers are missing (FingerprintPusher, 2026-09-24). Add-only: a finger a
     * terminal already holds is never overwritten. One row per terminal.
     */
    public function pushFingerprints(Request $request, Employee $employee, FingerprintPusher $pusher): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        $data = $request->validate([
            'device_ids' => ['required', 'array', 'min:1'],
            'device_ids.*' => ['integer'],
        ]);

        set_time_limit(180);

        $devices = Device::query()->whereIn('id', $data['device_ids'])->orderBy('name')->get();

        try {
            $rows = $pusher->push($employee, $devices);
        } catch (\DomainException $e) {
            return ApiResponse::error($e->getMessage(), [], 503);
        }

        $written = array_filter($rows, fn ($r) => $r['status'] === 'written');
        $failed = array_filter($rows, fn ($r) => $r['status'] === 'failed');
        $fingers = collect($written)->sum(fn ($r) => count($r['slots']));

        $message = $written !== []
            ? "Wrote {$fingers} finger(s) for {$employee->name} to ".count($written).' terminal(s).'
            : "No fingerprints needed writing for {$employee->name}.";
        if ($failed !== []) {
            $message .= ' Failed on '.implode(', ', array_column($failed, 'device_name')).'.';
        }

        return ApiResponse::success(['terminals' => $rows], $message);
    }

    /**
     * Live read of this employee's enrollment on a terminal — which finger slots
     * are filled and whether a card is registered. Powers the hand picker, so it
     * runs on opening the enrollment dialog rather than on any list render.
     */
    public function enrollment(Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('enrollFingerprint', $employee);

        set_time_limit(60);

        try {
            return ApiResponse::success(
                $this->users->readEnrollment($device, $employee),
                "Read {$employee->name}'s enrollment from {$device->name}.",
            );
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not read enrollment: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Puts the terminal into live fingerprint-capture mode for this employee.
     * The device beeps as soon as the trigger lands (so the person standing at
     * it knows to place a finger), then this request blocks until a template is
     * captured or the device times out — hence the raised time limit.
     */
    public function enrollFingerprint(Request $request, Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('enrollFingerprint', $employee);

        $data = $request->validate([
            'finger_index' => ['required', 'integer', 'min:0', 'max:9'],
        ]);

        // The service waits ~30s for a finger; don't let PHP kill it first.
        set_time_limit(90);

        try {
            $result = $this->enrollment->captureFingerprint($device, $employee, (int) $data['finger_index']);

            // A capture that did not produce a template is the DEVICE'S answer —
            // nobody presented a finger, or it could not be read — not a transport
            // fault. 422 with the service's own wording, never a 5xx.
            if (! ($result['raw']['success'] ?? false)) {
                return ApiResponse::error($result['message'], $result['raw'], 422);
            }

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Fingerprint enrollment failed: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Clears the employee's card on the terminal, keeping their record and
     * fingerprints. The card lives in one field on the user record, so this
     * rewrites that record with card 0 rather than deleting anything.
     */
    public function deleteCard(Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        set_time_limit(90);

        try {
            $result = $this->enrollment->clearCard($device, $employee);

            // No card to clear is a 422 with the service's wording: the request was
            // understood, there was simply nothing to do.
            if (($result['raw']['previous_card'] ?? null) === null) {
                return ApiResponse::error($result['message'], $result['raw'], 422);
            }

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not remove the card: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Writes a typed card number onto the employee's record on the terminal —
     * the alternative to Scan card when the number is printed on the card.
     */
    public function assignCard(Request $request, Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('enrollCard', $employee);

        $data = $request->validate([
            // Digits only: the record holds one unsigned 32-bit number. Leading zeros
            // as printed on the card ("0002857525") are the same number.
            'card_number' => ['required', 'string', 'regex:/^\d{1,10}$/'],
        ], [
            'card_number.regex' => 'Enter the card number as digits only, up to 10.',
        ]);

        set_time_limit(90);

        try {
            $result = $this->enrollment->assignCard($device, $employee, (int) $data['card_number']);

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (\InvalidArgumentException|\DomainException $e) {
            return ApiResponse::error($e->getMessage(), ['card_number' => [$e->getMessage()]], 422);
        } catch (UnsupportedCommandException $e) {
            return ApiResponse::error($e->getMessage(), [], 422);
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not write the card: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Deletes one fingerprint from the terminal, keeping the employee's other
     * fingers and their card. Destructive: the person must re-enroll that finger.
     */
    public function deleteFingerprint(Employee $employee, Device $device, int $slot): JsonResponse
    {
        $this->authorize('pushToDevice', $employee);

        // A bad slot is the caller's mistake, not the terminal's — 422, not 502.
        if ($slot < 0 || $slot > 9) {
            return ApiResponse::error('Invalid finger slot.', ['slot' => ['The slot must be between 0 and 9.']], 422);
        }

        set_time_limit(90);

        try {
            $result = $this->enrollment->deleteFingerprint($device, $employee, $slot);

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Could not delete the fingerprint: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * Puts the terminal into live card-read mode for this employee. Beeps on
     * trigger, then blocks until a card is swiped, writing the card number onto
     * their existing device record.
     */
    public function enrollCard(Employee $employee, Device $device): JsonResponse
    {
        $this->authorize('enrollCard', $employee);

        // The service waits ~20s for a card swipe.
        set_time_limit(90);

        try {
            $result = $this->enrollment->captureCard($device, $employee);

            if (! ($result['raw']['success'] ?? false)) {
                // Nobody tapped a card within the window. The device answered; it
                // just answered "nothing happened".
                return ApiResponse::error($result['message'], $result['raw'], 422);
            }

            return ApiResponse::success($result['raw'], $result['message']);
        } catch (DeviceException $e) {
            return ApiResponse::error("Card enrollment failed: {$e->getMessage()}", [], 502);
        }
    }

    /**
     * The Device role field writes a terminal role on save. Making someone more than a normal user, or changing
     * an existing role, needs employees.terminal-admin (owner, 2026-11-26). A new employee as a normal user, or
     * an edit that leaves the role as it was, needs nothing extra.
     */
    private function guardTerminalRole(Request $request, array $data, ?Employee $employee): void
    {
        if (! array_key_exists('privilege', $data) || $request->user()->can('employees.terminal-admin')) {
            return;
        }
        $new = $data['privilege'] ?: null;
        $changed = $employee === null ? ! in_array($new, [null, 'user'], true) : $new !== ($employee->privilege ?: null);
        if ($changed) {
            throw \Illuminate\Validation\ValidationException::withMessages(['privilege' => ['You may not change device roles. Ask someone with "Make employees administrators on terminals".']]);
        }
    }
}
