<?php

namespace App\Services\Attendance;

use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\Scopes\CompanyScope;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;

/**
 * The one definition of "which punches may this user see, under these filters".
 *
 * The punch log is read by the JSON list endpoint and by the PDF export, and the
 * two must never disagree: an export that ignored the self-only rule would hand
 * an employee the whole company's movements in a downloadable file. Keeping the
 * scoping here means the rule is written once and both callers inherit it.
 *
 * Tenant isolation is not this class's job — TenantScope already applies.
 */
final class PunchLogQuery
{
    /** May this user read the punch log at all — their own rows or everyone's? */
    public static function allowed(User $user): bool
    {
        return $user->can('attendance.view') || $user->can('attendance.view.self');
    }

    /**
     * True when the user may see ONLY their own punches. Such a user's
     * `employee_id` filter is ignored rather than honoured, so a crafted query
     * string cannot widen what they get back.
     */
    public static function selfOnly(User $user): bool
    {
        return ! $user->can('attendance.view');
    }

    /**
     * `company_id` (or `none` for people in no company) and `department_id` (2026-11-03;
     * until then one tree node). A punch matched to no employee belongs to no company, so
     * any company or department filter leaves it out.
     *
     * @param  array{employee_id?:int|string|null,device_id?:int|string|null,company_id?:int|string|null,department_id?:int|string|null,search?:string|null,from?:string|null,to?:string|null}  $filters
     */
    public static function build(User $user, bool $selfOnly, array $filters): Builder
    {
        $value = fn (string $key) => ($filters[$key] ?? null) === '' ? null : ($filters[$key] ?? null);

        return AttendanceLog::query()
            ->when($selfOnly, fn ($q) => $q->where('employee_id', $user->employee_id))
            ->when(! $selfOnly && $value('employee_id') !== null, fn ($q) => $q->where('employee_id', (int) $filters['employee_id']))
            ->when($value('device_id') !== null, fn ($q) => $q->where('device_id', (int) $filters['device_id']))
            ->when($value('company_id') === 'none', fn ($q) => $q->whereIn('employee_id', fn ($e) => $e->select('id')->from('employees')->whereNull('company_id')))
            /*
             * A company's punches are its own employees' (from any terminal) AND every punch on its own
             * terminals by someone from another company (owner, 2026-12-01: "show the employee in both, the
             * attendance of his company and where he punched, and mention he is from Promoseven"). The
             * resource marks those as `guest_company_name`. A department filter stays people-only.
             */
            ->when(
                $value('company_id') !== null && $value('company_id') !== 'none',
                fn ($q) => $q->where(fn ($w) => $w
                    // His punches when this is one of his companies (company_employee, 2026-12-30).
                    ->whereIn('employee_id', fn ($m) => $m->select('employee_id')->from('company_employee')->where('company_id', (int) $filters['company_id'])
                        ->union(\Illuminate\Support\Facades\DB::table('employees')->select('id')->where('company_id', (int) $filters['company_id'])))
                    ->orWhere(fn ($g) => $g
                        ->whereNotNull('employee_id')
                        ->whereIn('device_id', fn ($d) => $d->select('id')->from('devices')->where('company_id', (int) $filters['company_id'])))),
            )
            ->when($value('department_id') !== null, fn ($q) => $q->whereIn('employee_id', fn ($m) => $m->select('employee_id')->from('company_employee')->where('department_id', (int) $filters['department_id'])
                ->union(\Illuminate\Support\Facades\DB::table('employees')->select('id')->where('department_id', (int) $filters['department_id']))))
            // Every word must match the employee's first name, last name or code, or
            // the PIN the terminal stamped — the same rule as the Employees search, so
            // the full name as displayed finds the person. A punch nobody is linked to
            // can still be found by its PIN.
            ->when($value('search') !== null, function ($q) use ($filters) {
                foreach (preg_split('/\s+/', trim((string) $filters['search']), -1, PREG_SPLIT_NO_EMPTY) as $word) {
                    $term = '%'.$word.'%';
                    // The matching people first, then their punches by id: a few
                    // hundred employees are cheap to scan, and a correlated EXISTS per
                    // punch took ~1s over 150k punches on SQL Server (2026-10-11).
                    $ids = Employee::query()
                        ->where(fn ($e) => $e
                            ->where('name', 'like', $term)
                            ->orWhere('last_name', 'like', $term)
                            ->orWhere('employee_code', 'like', $term))
                        ->pluck('id');
                    $q->where(fn ($w) => $w
                        ->where('device_user_id', 'like', $term)
                        // The number the terminal recorded, before the CPR replaced it.
                        ->orWhere('original_device_user_id', 'like', $term)
                        ->orWhereIn('employee_id', $ids));
                }
            })
            ->when($value('from') !== null, fn ($q) => $q->where('punched_at', '>=', self::dayStart($filters['from'])))
            ->when($value('to') !== null, fn ($q) => $q->where('punched_at', '<=', self::dayEnd($filters['to'])))
            ->latest('punched_at');
    }

    /**
     * What a punch list loads with each punch. The employee and their company are loaded past CompanyScope:
     * a punch on this user's terminal by someone from another company is theirs to see (CompanyScope allowed
     * the row), and it must show that person's name and company, not "Unmatched" (2026-12-01).
     *
     * @param  list<string>  $employeeColumns
     */
    public static function relations(array $employeeColumns = ['id', 'name', 'last_name', 'employee_code', 'photo_path']): array
    {
        return [
            'employee' => fn ($q) => $q->withoutGlobalScope(CompanyScope::class)->select([...$employeeColumns, 'company_id']),
            'employee.company' => fn ($q) => $q->withoutGlobalScope(CompanyScope::class)->select(['id', 'name']),
            // Every company the person belongs to (2026-12-30): a terminal of any of them is home, not a visit.
            'employee.companies' => fn ($q) => $q->withoutGlobalScope(CompanyScope::class)->select(['companies.id', 'companies.name']),
            'device:id,name,company_id',
        ];
    }

    /**
     * The visitor's own company, for "From Promoseven" beside the name (owner, 2026-12-01).
     *
     * Viewing one company (`$viewCompanyId`): set for a punch by someone who is not that company's, which is a
     * punch on its terminal by a visitor. In their own company's list a person is never labelled. With no
     * company chosen: set when the terminal belongs to another company than the person. Null for an unmatched
     * punch or a terminal in no company. A person in no company reads "No company".
     */
    public static function guestCompanyName(\App\Models\AttendanceLog $log, int|string|null $viewCompanyId = null): ?string
    {
        $employee = $log->employee;
        if ($employee === null) {
            return null;
        }

        $home = $employee->company_id === null ? null : (int) $employee->company_id;
        $where = is_numeric($viewCompanyId) ? (int) $viewCompanyId : ($log->device?->company_id === null ? null : (int) $log->device->company_id);
        // All of the person's companies (2026-12-30): someone at City One Hotel and The7Hotel is at home in both.
        $mine = $employee->relationLoaded('companies') ? $employee->companies->pluck('id')->map(fn ($c) => (int) $c)->all() : [];

        if ($where === null || $home === $where || in_array($where, $mine, true)) {
            return null;
        }

        return $employee->company?->name ?? 'No company';
    }

    /*
    | A date typed into a filter is an OFFICE-LOCAL date, and punched_at is UTC.
    |
    | Both conversions below therefore go through config('attendance.timezone'),
    | the same zone AttendanceSummaryService uses, so a range means the same thing
    | on the punch list, in a summary and in a printed export.
    |
    | This is the rule-10 trap in its filtering form. Comparing a bare
    | 'YYYY-MM-DD' against a UTC column silently shifted every boundary by the
    | office offset (+03:00 here), so "from the 1st" dropped the first three hours
    | of the 1st, and "to the 14th" — midnight, not end of day — dropped the whole
    | of the 14th. An export header that printed those dates would have been
    | stating a range the query did not actually run.
    */
    private static function dayStart(string $date): Carbon
    {
        return Carbon::parse($date, config('attendance.timezone'))->startOfDay()->utc();
    }

    private static function dayEnd(string $date): Carbon
    {
        return Carbon::parse($date, config('attendance.timezone'))->endOfDay()->utc();
    }
}
