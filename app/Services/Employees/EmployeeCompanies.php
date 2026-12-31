<?php

namespace App\Services\Employees;

use App\Models\Department;
use App\Models\Employee;
use Illuminate\Support\Facades\DB;

/**
 * Writes the companies an employee belongs to (owner, 2026-12-30: one person working at several places).
 *
 * company_employee holds every membership with its department; exactly one is primary, and
 * employees.company_id / department_id always mirror it, so every reader of "the company" (integration API,
 * exports, older code) sees the main one. A person with no company has no rows and nulls on the employee.
 */
final class EmployeeCompanies
{
    /**
     * @param  list<array{company_id:int, department_id:?int}>  $memberships  in order; the first is primary unless one says primary
     */
    public static function sync(Employee $employee, array $memberships, ?int $primaryCompanyId = null): void
    {
        $rows = [];
        foreach ($memberships as $m) {
            $cid = (int) $m['company_id'];
            if (isset($rows[$cid])) {
                continue; // one membership per company
            }
            $dept = isset($m['department_id']) && $m['department_id'] !== null && $m['department_id'] !== '' ? (int) $m['department_id'] : null;
            // A department must belong to the company it is filed under; anything else is dropped, not guessed.
            if ($dept !== null && (int) Department::query()->whereKey($dept)->value('company_id') !== $cid) {
                $dept = null;
            }
            $rows[$cid] = ['company_id' => $cid, 'department_id' => $dept];
        }

        $primary = $primaryCompanyId !== null && isset($rows[$primaryCompanyId]) ? $primaryCompanyId : (array_key_first($rows));

        DB::transaction(function () use ($employee, $rows, $primary) {
            DB::table('company_employee')->where('employee_id', $employee->id)->whereNotIn('company_id', array_keys($rows) ?: [0])->delete();
            foreach ($rows as $cid => $r) {
                DB::table('company_employee')->updateOrInsert(
                    ['employee_id' => $employee->id, 'company_id' => $cid],
                    ['tenant_id' => $employee->tenant_id, 'department_id' => $r['department_id'], 'is_primary' => $cid === $primary, 'updated_at' => now(), 'created_at' => now()],
                );
            }
            $main = $primary !== null ? $rows[$primary] : null;
            // Mirror the main membership on the employee row without re-firing the employee's own save logic.
            $employee->forceFill(['company_id' => $main['company_id'] ?? null, 'department_id' => $main['department_id'] ?? null]);
            if ($employee->isDirty(['company_id', 'department_id'])) {
                $employee->save();
            } else {
                // Only the extra companies changed: still a change to this person, so every open page refreshes
                // (rule 18: updated_at moves the live stamp and the employees module's MQTT event).
                $employee->touch();
            }
        });
    }

    /**
     * Keeps company_employee in step when only the single company/department columns were written (the integration
     * API, the transfer tools, imports): the main membership follows them, extra memberships are kept.
     */
    public static function mirrorPrimary(Employee $employee): void
    {
        if ($employee->company_id === null) {
            DB::table('company_employee')->where('employee_id', $employee->id)->where('is_primary', true)->delete();

            return;
        }
        DB::transaction(function () use ($employee) {
            // The old MAIN company is left, not kept as an extra one (2026-12-31): a transfer through the single
            // column (integration API, imports) is a move. Keeping it is an explicit choice made through sync().
            DB::table('company_employee')->where('employee_id', $employee->id)->where('company_id', '!=', $employee->company_id)->where('is_primary', true)->delete();
            DB::table('company_employee')->updateOrInsert(
                ['employee_id' => $employee->id, 'company_id' => (int) $employee->company_id],
                ['tenant_id' => $employee->tenant_id, 'department_id' => $employee->department_id, 'is_primary' => true, 'updated_at' => now(), 'created_at' => now()],
            );
        });
    }
}
