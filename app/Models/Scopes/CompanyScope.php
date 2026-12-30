<?php

namespace App\Models\Scopes;

use App\Models\AttendanceLog;
use App\Models\Company;
use App\Models\Department;
use App\Models\Device;
use App\Models\Employee;
use App\Support\CompanyAccess;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * A user limited to some companies sees only those (CompanyAccess, owner 2026-11-05). Beside
 * TenantScope, the same way: every query on these models is constrained, so no screen,
 * report, export or API endpoint has to remember to.
 *
 *   Company        its id is one of theirs
 *   Department     its company is one of theirs
 *   Employee       their company is one of theirs (no company = hidden)
 *   AttendanceLog  its employee is one of theirs, or it was punched on one of their terminals by
 *                  someone linked to an employee (2026-12-01); linked to nobody = hidden
 *
 * Does nothing for a user with every company, or with nobody signed in (jobs, console).
 */
class CompanyScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $ids = CompanyAccess::ids();
        if ($ids === null) {
            return;
        }

        $table = $model->getTable();

        match (true) {
            $model instanceof Company => $builder->whereIn("{$table}.id", $ids),
            // A terminal in no company is hidden from a limited user too: it is nobody's to them.
            $model instanceof Department, $model instanceof Device => $builder->whereIn("{$table}.company_id", $ids),
            // A person is theirs when ANY of the person's companies is (company_employee, 2026-12-30).
            $model instanceof Employee => $builder->where(fn ($w) => $w
                ->whereIn("{$table}.id", fn ($q) => $q->select('employee_id')->from('company_employee')->whereIn('company_id', $ids))
                ->orWhereIn("{$table}.company_id", $ids)),
            // Their own people's punches, and anyone's punch on one of their terminals (2026-12-01: a guest
            // from another company is shown where he punched, marked with his company).
            $model instanceof AttendanceLog => $builder->where(fn ($w) => $w
                ->whereIn("{$table}.employee_id", fn ($q) => $q->select('employee_id')->from('company_employee')->whereIn('company_id', $ids)
                    ->union(\Illuminate\Support\Facades\DB::table('employees')->select('id')->whereIn('company_id', $ids)))
                ->orWhere(fn ($g) => $g
                    ->whereNotNull("{$table}.employee_id")
                    ->whereIn("{$table}.device_id", fn ($q) => $q->select('id')->from('devices')->whereIn('company_id', $ids)))),
            default => null,
        };
    }
}
