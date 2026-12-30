<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use App\Models\Concerns\LimitedToUserCompanies;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A company the organisation runs: PROMOSEVEN, Camelot, GoodWheels (owner, 2026-11-02).
 *
 * Until 2026-11-03 a company was a `departments` row with no parent; the migration
 * 2026_11_03_100000_create_companies_table moved them here WITH THEIR IDS. Departments belong
 * to one company; an employee has a company, and optionally a department in it. One level
 * above all of this is the tenant (the whole organisation), which is something else.
 */
class Company extends Model
{
    use BelongsToTenant, SoftDeletes, LimitedToUserCompanies;

    protected $fillable = ['tenant_id', 'name', 'code', 'manager_id', 'location', 'latitude', 'longitude'];

    /** The map pin (2026-12-01): floats, or null when no point is set. */
    protected function casts(): array
    {
        return ['latitude' => 'float', 'longitude' => 'float'];
    }

    /** The terminals that belong to this company (devices.company_id, 2026-11-11). */
    public function devices(): HasMany
    {
        return $this->hasMany(Device::class);
    }

    public function departments(): HasMany
    {
        return $this->hasMany(Department::class);
    }

    /**
     * Everyone who belongs to this company, as main company or not (company_employee, 2026-12-30). Counts on the
     * Companies page and the delete guard use it, so a person at two places counts in both.
     */
    public function employees(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Employee::class, 'company_employee')->withPivot(['department_id', 'is_primary']);
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'manager_id');
    }
}
