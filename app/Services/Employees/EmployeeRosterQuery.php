<?php

namespace App\Services\Employees;

use App\Models\Employee;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The Employees screen's filters, as one query.
 *
 * Shared by the roster list (EmployeeController::index) and its PDF / Excel export
 * (ExportController::employees*), so an export is exactly the people the screen shows
 * with the same tree node, search, terminal and status picked (owner, 2026-10-21:
 * "all employees" exports everyone, a company exports that company). Two copies of
 * these rules would drift, and a file that lists different people from the screen it
 * was exported from is worse than no file.
 *
 * Tenant scoping comes from Employee's global scope, as everywhere else.
 */
class EmployeeRosterQuery
{
    /** The query-string keys this reads, for a controller's validate(). */
    public const RULES = [
        'search' => ['nullable', 'string', 'max:100'],
        // Company and department (two columns since 2026-11-03). company_id=none is the
        // tree's "Unassigned" node: people in no company.
        'company_id' => ['nullable', 'regex:/^(none|\d+)$/'],
        'department_id' => ['nullable', 'integer'],
        'is_active' => ['nullable', 'boolean'],
        'resigned' => ['nullable', 'boolean'],
        'device_id' => ['nullable', 'integer'],
        'unenrolled' => ['nullable', 'boolean'],
        // Their role on the terminals (owner, 2026-11-10: "who is admin and where"): admin =
        // administrator on at least one terminal (on device_id when one is chosen); user = on
        // a terminal and administrator on none of them (or not on that one).
        'terminal_role' => ['nullable', 'in:admin,user'],
        // Punches (owner, 2026-11-16: "those that do not have punches"): none = no punch in the
        // system from any terminal; some = at least one. The same count as the Punches column.
        'punches' => ['nullable', 'in:none,some'],
        // Terminal user ID against Personnel ID (owner, 2026-11-16: "whose device user ID is the
        // same as their personal ID"). same = on a terminal, and every live terminal ID equals
        // their Personnel ID (employee_code); different = on a terminal under some other ID
        // somewhere (or with no Personnel ID). On the chosen terminal only, when one is chosen.
        'device_user_id' => ['nullable', 'in:same,different'],
        // Company and department tags (owner, 2026-12-31: "who works in 7hotel, City One and Coral Bay").
        // c:<id> a company, d:<id> a department; places_match all (default) | any | exact (these companies
        // and no other).
        'places' => ['nullable', 'array', 'max:20'],
        'places.*' => ['string', 'regex:/^[cd]:\d+$/'],
        'places_match' => ['nullable', 'in:all,any,exact'],
    ];

    /**
     * The tag filter. Each tag is "works at this company" / "is in this department" through any of the person's
     * companies (company_employee) or the main columns, exactly as the tree's single choice (OrgScope).
     */
    public static function applyPlaces(Builder $q, array $tags, string $match): Builder
    {
        $table = $q->getModel()->getTable();
        $companies = [];
        $departments = [];
        foreach ($tags as $tag) {
            // The list does not validate its query (the export does, with RULES): a malformed tag is ignored.
            if (! is_string($tag) || preg_match('/^[cd]:\d+$/', $tag) !== 1) {
                continue;
            }
            [$kind, $id] = explode(':', $tag, 2);
            $kind === 'c' ? $companies[] = (int) $id : $departments[] = (int) $id;
        }
        if ($companies === [] && $departments === []) {
            return $q;
        }
        $inCompany = fn ($w, int $id) => $w->where(fn ($x) => $x
            ->whereIn("{$table}.id", fn ($m) => $m->select('employee_id')->from('company_employee')->where('company_id', $id))
            ->orWhere("{$table}.company_id", $id));
        $inDepartment = fn ($w, int $id) => $w->where(fn ($x) => $x
            ->whereIn("{$table}.id", fn ($m) => $m->select('employee_id')->from('company_employee')->where('department_id', $id))
            ->orWhere("{$table}.department_id", $id));

        if ($match === 'any') {
            return $q->where(function ($w) use ($companies, $departments, $inCompany, $inDepartment) {
                foreach ($companies as $id) {
                    $w->orWhere(fn ($x) => $inCompany($x, $id));
                }
                foreach ($departments as $id) {
                    $w->orWhere(fn ($x) => $inDepartment($x, $id));
                }
            });
        }

        foreach ($companies as $id) {
            $inCompany($q, $id);
        }
        foreach ($departments as $id) {
            $inDepartment($q, $id);
        }
        if ($match === 'exact') {
            // These companies and no other: a department tag counts as its company.
            $allowed = array_values(array_unique([...$companies,
                ...\App\Models\Department::query()->whereIn('id', $departments ?: [0])->pluck('company_id')->map(fn ($v) => (int) $v)->all()]));
            $q->whereIn("{$table}.company_id", $allowed)
                ->whereNotIn("{$table}.id", fn ($m) => $m->select('employee_id')->from('company_employee')->whereNotIn('company_id', $allowed));
        }

        return $q;
    }

    public static function build(Request $request): Builder
    {
        return Employee::query()
            /*
             * Every word must match somewhere (2026-10-11). The list shows first and
             * last name together, so "ali mohamed" has to find ALI / MOHAMED JAAFAR
             * even though the two words live in different columns. Word by word rather
             * than a CONCAT, which SQL Server and SQLite spell differently.
             */
            ->when($request->filled('search'), function ($q) use ($request) {
                $words = preg_split('/\s+/', $request->string('search')->trim()->toString(), -1, PREG_SPLIT_NO_EMPTY);
                foreach ($words as $word) {
                    $term = '%'.$word.'%';
                    $q->where(function ($sub) use ($term) {
                        $sub->where('name', 'like', $term)
                            ->orWhere('last_name', 'like', $term)
                            ->orWhere('employee_code', 'like', $term)
                            ->orWhere('department', 'like', $term)
                            ->orWhere('job_title', 'like', $term)
                            ->orWhere('email', 'like', $term);
                    });
                }
            })
            // A company lists everyone in it, its departments included (the row carries
            // company_id). `none` is the tree's "Unassigned" node — a real state, not an id.
            // Through OrgScope since 2026-12-30: a company or department means any of the person's companies.
            ->tap(fn ($q) => \App\Support\OrgScope::from($request->query())->apply($q))
            ->tap(fn ($q) => self::applyPlaces($q, (array) $request->query('places', []), (string) $request->query('places_match', 'all')))
            ->when($request->filled('is_active'), fn ($q) => $q->where('is_active', $request->boolean('is_active')))
            // Resigned (2026-10-12): `1` only them, `0` everyone still employed. Absent =
            // both, so other callers (search, merge) still find a resigned person.
            // A resignation counts once its date is reached (2026-11-17): someone resigning on a
            // future date is still current staff until then.
            ->when($request->filled('resigned') && Employee::hasEmploymentColumns(), fn ($q) => $request->boolean('resigned')
                ? $q->resignedNow()
                : $q->notResignedNow())
            // Enrolled on a specific terminal, via the live mapping — not the flat
            // snapshot columns, which cannot say WHICH device once there are two.
            ->when($request->filled('device_id'), fn ($q) => $q->whereHas(
                'deviceMaps',
                fn ($m) => $m->where('device_id', $request->integer('device_id'))->whereNull('valid_to'),
            ))
            // Administrator / normal user, by the live links' device_privilege, as of each
            // terminal's last roster or enrollment read (the role a terminal last reported).
            ->when($request->query('terminal_role') === 'admin', fn ($q) => $q->whereHas(
                'deviceMaps',
                fn ($m) => $m->whereNull('valid_to')->where('device_privilege', '>', 0)
                    ->when($request->filled('device_id'), fn ($d) => $d->where('device_id', $request->integer('device_id'))),
            ))
            ->when($request->query('terminal_role') === 'user', fn ($q) => $q
                ->whereHas('deviceMaps', fn ($m) => $m->whereNull('valid_to')
                    ->when($request->filled('device_id'), fn ($d) => $d->where('device_id', $request->integer('device_id'))))
                ->whereDoesntHave('deviceMaps', fn ($m) => $m->whereNull('valid_to')->where('device_privilege', '>', 0)
                    ->when($request->filled('device_id'), fn ($d) => $d->where('device_id', $request->integer('device_id')))))
            ->when($request->query('punches') === 'none', fn ($q) => $q->whereDoesntHave('attendanceLogs'))
            ->when($request->query('punches') === 'some', fn ($q) => $q->whereHas('attendanceLogs'))
            ->when($request->query('device_user_id') === 'same', fn ($q) => $q
                ->whereNotNull('employees.employee_code')
                ->whereHas('deviceMaps', fn ($m) => self::liveOn($m, $request))
                ->whereDoesntHave('deviceMaps', fn ($m) => self::liveOn($m, $request)
                    ->whereColumn('employee_device_maps.device_user_id', '!=', 'employees.employee_code')))
            ->when($request->query('device_user_id') === 'different', fn ($q) => $q
                ->whereHas('deviceMaps', fn ($m) => self::liveOn($m, $request)
                    ->where(fn ($w) => $w
                        ->whereColumn('employee_device_maps.device_user_id', '!=', 'employees.employee_code')
                        ->orWhereNull('employees.employee_code'))))
            // On no terminal at all: they cannot clock in anywhere.
            ->when($request->boolean('unenrolled'), fn ($q) => $q->whereDoesntHave(
                'deviceMaps',
                fn ($m) => $m->whereNull('valid_to'),
            ))
            ->orderBy('name');
    }

    /** Live terminal links, on the chosen terminal when one is chosen. */
    private static function liveOn(Builder $maps, Request $request): Builder
    {
        return $maps->whereNull('valid_to')
            ->when($request->filled('device_id'), fn ($d) => $d->where('device_id', $request->integer('device_id')));
    }
}
