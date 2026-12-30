<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

/**
 * One company an employee belongs to, with its department (company_employee, 2026-12-30). Written by
 * EmployeeCompanies; read mostly as Employee::companies(). This model exists so the live stamps
 * (LiveController) and anything else needing a tenant-scoped query of the table have one.
 */
class CompanyEmployee extends Model
{
    use BelongsToTenant;

    protected $table = 'company_employee';

    protected $fillable = ['tenant_id', 'employee_id', 'company_id', 'department_id', 'is_primary'];

    protected function casts(): array
    {
        return ['is_primary' => 'boolean'];
    }
}
