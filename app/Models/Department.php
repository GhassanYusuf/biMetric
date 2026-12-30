<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use App\Models\Concerns\LimitedToUserCompanies;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use HasFactory, BelongsToTenant, SoftDeletes, LimitedToUserCompanies;

    protected $fillable = [
        'tenant_id',
        'company_id',
        'name',
        'code',
        'manager_id',
    ];

    /*
     * A department belongs to exactly one company (2026-11-03). Until then a company was a
     * department with no parent; see Company and the create_companies_table migration.
     * Departments are flat under their company: no department under a department.
     */
    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    /** Everyone filed under this department in one of their companies (company_employee, 2026-12-30). */
    public function employees(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Employee::class, 'company_employee', 'department_id', 'employee_id')->withPivot(['company_id', 'is_primary']);
    }

    /** "PROMOSEVEN › Finance": the name as screens and reports print it. Load `company`. */
    public function path(): string
    {
        return $this->company === null ? $this->name : "{$this->company->name} › {$this->name}";
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'manager_id');
    }
}
