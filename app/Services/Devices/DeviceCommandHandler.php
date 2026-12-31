<?php

namespace App\Services\Devices;

use App\Contracts\BiometricDeviceDriver;
use App\Models\Device;
use App\Models\DeviceCommand;
use App\Models\Employee;
use Promoseven\Biometric\Client\Device as ProtocolDevice;
use Promoseven\Biometric\Exception\ProtocolException;

/**
 * Routes a queued command to the service that performs it.
 *
 * Deliberately thin: this is a dispatch table, not a place for logic. Each arm hands
 * off to a service that owns the actual behaviour, so the same operation is callable
 * synchronously (from a console command or a UI probe) and asynchronously (through
 * the queue) without duplication.
 *
 * Every arm returns a message an operator can read plus optional raw device output
 * for troubleshooting — that shape is what DeviceCommand stores.
 */
class DeviceCommandHandler
{
    public function __construct(
        private readonly BiometricDeviceDriver $driver,
        private readonly AttendanceSyncService $attendance,
        private readonly DeviceUserSyncService $users,
        private readonly EnrollmentOrchestratorService $enrollment,
        private readonly DeviceHealthService $health,
    ) {}

    /**
     * @return array{message:string, raw?:array<string,mixed>}
     */
    public function handle(DeviceCommand $command): array
    {
        $device = $command->device;
        $payload = $command->payload ?? [];

        return match ($command->command) {
            DeviceCommand::HEALTH_CHECK => $this->health->check($device),

            DeviceCommand::READ_INFO => $this->health->readInfo($device),

            DeviceCommand::PROBE_CAPABILITIES => (function () use ($device) {
                $caps = $this->driver->probeCapabilities($device);
                $confirmed = count(array_filter($caps->toArray(), fn ($l) => $l === 'confirmed'));

                return [
                    'message' => "Probed {$device->name}: {$confirmed} capabilities confirmed.",
                    'raw' => ['capabilities' => $caps->toArray()],
                ];
            })(),

            DeviceCommand::SYNC_ATTENDANCE => $this->attendance->sync(
                $device,
                full: (bool) ($payload['full'] ?? false),
                command: $command,
                // Device-local dates, or null for the ordinary watermark read. Kept
                // as strings all the way from the request: the service owns turning
                // them into instants, because only it knows the device's timezone.
                from: $payload['from'] ?? null,
                to: $payload['to'] ?? null,
            ),

            DeviceCommand::CLEAR_ATTENDANCE => app(AttendanceClearService::class)->clear($device, $command),

            DeviceCommand::WIPE_DEVICE => app(DeviceWipeService::class)->wipe($device, (bool) ($payload['save_punches'] ?? true), $command),

            DeviceCommand::RESTART_DEVICE => app(DeviceRestartService::class)->restart($device),

            // The employee screen's push, one terminal per command (DC-056). The propagator reports a refusal or a
            // failure as data, never by throwing, so the row succeeds and the result says what happened.
            /*
             * `employee_ids` (bulk give access, 2026-12-31): ONE command per terminal works through the list. One
             * command per person made them wait behind each other for the device lock; at ~70 s a push on City One,
             * the 6th onward ran out of queue attempts before starting (8 of 13 lost on 2026-12-31).
             */
            DeviceCommand::PROPAGATE_EMPLOYEE => isset($payload['employee_ids']) ? (function () use ($device, $payload, $command) {
                $propagator = app(\App\Services\Employees\EmployeeDevicePropagator::class);
                $states = ['written' => [], 'skipped' => [], 'failed' => []];
                $results = [];
                $done = 0;
                foreach ((array) $payload['employee_ids'] as $id) {
                    $employee = \App\Models\Employee::query()->find((int) $id);
                    // Who is being written now, and how many are done: the bulk progress bar (2026-12-31).
                    self::progress($command, $done, $employee?->name);
                    if ($employee === null) {
                        $states['skipped'][] = "#{$id}";

                        continue;
                    }
                    try {
                        $result = $propagator->push($employee, [$device], (bool) ($payload['to_employee_code'] ?? false), (bool) ($payload['apply_role'] ?? false));
                        $state = count($result['written']) ? 'written' : (count($result['failed']) ? 'failed' : 'skipped');
                    } catch (\Throwable $e) {
                        // One person's failure never stops the rest of the list.
                        $result = ['written' => [], 'skipped' => [], 'failed' => [['device_id' => $device->id, 'device_name' => $device->name, 'error' => $e->getMessage()]]];
                        $state = 'failed';
                    }
                    $states[$state][] = $employee->name;
                    $results[$employee->id] = $result;
                    self::progress($command, ++$done, null);
                }
                $total = count((array) $payload['employee_ids']);
                $message = count($states['written'])." of {$total} written to {$device->name}.";
                if ($states['failed']) {
                    $message .= ' FAILED: '.implode(', ', $states['failed']).'.';
                }
                if ($states['skipped']) {
                    $message .= ' Skipped: '.implode(', ', $states['skipped']).'.';
                }

                return ['message' => $message, 'raw' => ['propagations' => $results, 'states' => $states]];
            })() : (function () use ($device, $payload) {
                $employee = $this->employee($payload);
                $result = app(\App\Services\Employees\EmployeeDevicePropagator::class)->push(
                    $employee, [$device], (bool) ($payload['to_employee_code'] ?? false), (bool) ($payload['apply_role'] ?? false),
                );
                $state = count($result['written']) ? 'written' : (count($result['failed']) ? 'failed' : 'skipped');

                return [
                    'message' => "{$employee->name} on {$device->name}: {$state}.",
                    'raw' => ['propagation' => $result],
                ];
            })(),

            DeviceCommand::SYNC_ENROLLMENT => $this->users->syncEnrollmentState($device),

            DeviceCommand::IMPORT_EMPLOYEES => $this->importStaff($device),

            DeviceCommand::RECONCILE_USERS => $this->users->reconcile($device),

            DeviceCommand::REBUILD_DEVICE => app(DeviceRebuildService::class)->backupAndFanOut($device, $payload),

            DeviceCommand::REBUILD_PERSON => app(DeviceRebuildService::class)->rebuildPerson($device, $this->employee($payload)),

            DeviceCommand::REBUILD_REMOVE => app(DeviceRebuildService::class)->removeUnlinked($device, (string) ($payload['device_user_id'] ?? '')),

            DeviceCommand::PUSH_USER => $this->users->pushEmployee(
                $device,
                $this->employee($payload),
            ),

            DeviceCommand::REMOVE_USER => $this->users->removeEmployee(
                $device,
                $this->employee($payload),
            ),

            DeviceCommand::REMOVE_USERS => $this->removeMany($device, $payload, $command),

            DeviceCommand::ENROLL_FINGERPRINT => $this->enrollment->captureFingerprint(
                $device,
                $this->employee($payload),
                (int) ($payload['finger_slot'] ?? 0),
                $command,
            ),

            DeviceCommand::ENROLL_CARD => $this->enrollment->captureCard(
                $device,
                $this->employee($payload),
                $command,
            ),

            DeviceCommand::DELETE_FINGERPRINT => $this->enrollment->deleteFingerprint(
                $device,
                $this->employee($payload),
                (int) ($payload['finger_slot'] ?? -1),
            ),

            DeviceCommand::CLEAR_CARD => $this->enrollment->clearCard(
                $device,
                $this->employee($payload),
            ),

            DeviceCommand::SYNC_TIME => (function () use ($device) {
                // Each family sets its clock its own way (contract setClock, 2026-10-11:
                // the C3 door panels via DATETIME); this used to speak ZKTeco directly.
                ['before' => $before, 'after' => $after] = $this->driver->setClock($device);

                // Read back rather than trusting the write: the device stamps every
                // future punch with this clock, so a silently rejected write would
                // corrupt attendance from here on.
                $zone = \App\Support\Timezone::forDevice($device);
                $now = new \DateTimeImmutable('now', new \DateTimeZone($zone));
                $off = $after === null ? null : abs(strtotime($after->format('Y-m-d H:i:s')) - strtotime($now->format('Y-m-d H:i:s')));
                if ($off === null || $off > 60) {
                    throw new \RuntimeException(
                        "{$device->name} accepted the clock but reads back "
                        .($after?->format('Y-m-d H:i:s') ?? 'nothing')." instead of {$now->format('Y-m-d H:i:s')} ({$zone})."
                    );
                }

                return [
                    'message' => sprintf(
                        'Device clock set. Was %s, now %s.',
                        $before?->format('Y-m-d H:i:s') ?? 'unreadable',
                        $after?->format('Y-m-d H:i:s') ?? 'unreadable',
                    ),
                    'raw' => [
                        'before' => $before?->format('c'),
                        'after' => $after?->format('c'),
                    ],
                ];
            })(),

            default => throw new ProtocolException(
                "Unknown device command '{$command->command}'.",
                ['command' => $command->command],
            ),
        };
    }

    /**
     * Resolves the employee a command targets.
     *
     * withoutGlobalScopes is safe here because ProcessDeviceCommand has already
     * restored the tenant, and the id came from a command row inside that tenant.
     *
     * @param  array<string,mixed>  $payload
     */
    /**
     * Devices → Import staff, start to finish (owner, 2026-11-02, casebook DC-037).
     *
     * 1. Reads the terminal's roster first (read-only). Import works from the roster, and
     *    nothing else fills it for a new terminal: the nightly job copies fingerprints but
     *    reads no roster, so the first terminal an operator added and imported themselves
     *    (JJs) answered "has not had its roster read yet".
     * 2. Creates and links the employees, as importFromDevice() always has.
     * 3. Queues the fingerprint and card copy (SYNC_ENROLLMENT, read-only), which runs right
     *    after this command (one command per terminal at a time), instead of the people
     *    arriving now and their fingerprints only at the nightly read.
     */
    private function importStaff(Device $device): array
    {
        $roster = app(DeviceAdoptionService::class)->readRoster($device);
        $result = $this->users->importFromDevice($device);

        if (($result['raw']['created'] ?? 0) > 0) {
            $read = app(DeviceCommandBus::class)->dispatch($device, DeviceCommand::SYNC_ENROLLMENT);
            $result['message'] .= ' Their fingerprints and cards are being copied into the system now.';
            $result['raw']['fingerprint_read_command_id'] = $read->id;
        }
        $result['raw']['roster'] = $roster['raw'] ?? null;

        return $result;
    }

    /**
     * REMOVE_USERS: several employees off one terminal with one read (2026-11-16). Only people still
     * linked to this terminal are taken — so a retry after the terminal stopped answering picks up
     * where it stopped — and each record marked for deletion is deleted as soon as that person is
     * off every terminal queued for them (EmployeeOffboarding::deleteIfOffAllTargets).
     *
     * @return array{message:string, raw:array<string,mixed>}
     */
    /**
     * Progress of a command that works through a list (bulk give / remove access): how many are done and who is
     * being written now. In the cache, not the row: it changes every minute and is worthless once the row has
     * its result. Read by EmployeeController::bulkTerminalsStatus.
     */
    public static function progress(DeviceCommand $command, int $done, ?string $current): void
    {
        \Illuminate\Support\Facades\Cache::put("command-progress:{$command->id}", ['done' => $done, 'current' => $current], now()->addHours(6));
    }

    private function removeMany(Device $device, array $payload, ?DeviceCommand $command = null): array
    {
        $deleteAfter = [];
        foreach ($payload['employees'] ?? [] as $row) {
            $deleteAfter[(int) $row['id']] = $row[\App\Services\Integration\EmployeeOffboarding::DELETE_AFTER] ?? null;
        }

        $stillOn = \App\Models\EmployeeDeviceMap::query()->where('device_id', $device->id)->whereNull('valid_to')
            ->whereIn('employee_id', array_keys($deleteAfter))->pluck('employee_id')->map(fn ($i) => (int) $i)->all();
        $employees = Employee::query()->whereIn('id', $stillOn)->orderBy('id')->get();

        if ($employees->isEmpty()) {
            return ['message' => "Nobody left to remove from {$device->name}.", 'raw' => ['device_id' => $device->id, 'removed' => [], 'refused' => []]];
        }

        $offboarding = app(\App\Services\Integration\EmployeeOffboarding::class);
        $done = count($deleteAfter) - $employees->count(); // already off before this run
        if ($command) {
            self::progress($command, $done, null);
        }

        return $this->users->removeEmployees($device, $employees, function (Employee $employee) use ($deleteAfter, $offboarding, $command, &$done) {
            if ($command) {
                self::progress($command, ++$done, null);
            }
            if (! empty($deleteAfter[$employee->id])) {
                $offboarding->deleteIfOffAllTargets($employee, $deleteAfter[$employee->id]);
            }
        });
    }

    private function employee(array $payload): Employee
    {
        $id = $payload['employee_id'] ?? null;

        if ($id === null) {
            throw new ProtocolException('This command requires an employee_id in its payload.');
        }

        $employee = Employee::query()->find($id);

        if ($employee === null) {
            throw new ProtocolException("Employee {$id} no longer exists.", ['employee_id' => $id]);
        }

        return $employee;
    }
}
