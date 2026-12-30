<?php

namespace App\Support;

use App\Models\Company;
use App\Models\Department;
use Illuminate\Database\Eloquent\Builder;

/**
 * Which part of the organisation a list, report or export covers (2026-11-03).
 *
 * Until the companies table, every screen and report took one tree node (`department_id`,
 * which could be a company) and expanded it to everything beneath. Now it is a company
 * and/or a department, read from the person's memberships (company_employee, 2026-12-30: one person may
 * belong to several companies), in one place:
 *
 *   company_id      a company: everyone in it, its departments included
 *   company_id=none people in no company (the tree's "Unassigned")
 *   department_id   one department
 */
final class OrgScope
{
    public function __construct(
        public readonly int|string|null $companyId = null,
        public readonly ?int $departmentId = null,
    ) {}

    /** From validated input with keys company_id / department_id (missing = everyone). */
    public static function from(array $input): self
    {
        $company = $input['company_id'] ?? null;
        $department = $input['department_id'] ?? null;

        return new self(
            $company === null || $company === '' ? null : ($company === 'none' ? 'none' : (int) $company),
            $department === null || $department === '' ? null : (int) $department,
        );
    }

    /** The validation rules for the two keys. */
    public static function rules(): array
    {
        return [
            'company_id' => ['nullable', 'regex:/^(none|\d+)$/'],
            'department_id' => ['nullable', 'integer'],
        ];
    }

    public function isEveryone(): bool
    {
        return $this->companyId === null && $this->departmentId === null;
    }

    /**
     * The company whose share a report shows (2026-12-30): the chosen company, or the chosen department's
     * company; null for everyone or "none". A person at several places then counts only that company's days.
     */
    public function reportCompany(): ?int
    {
        if (is_int($this->companyId)) {
            return $this->companyId;
        }
        if ($this->departmentId !== null) {
            $c = Department::query()->whereKey($this->departmentId)->value('company_id');

            return $c === null ? null : (int) $c;
        }

        return null;
    }

    /** Narrows an employees query. */
    public function apply(Builder $employees): Builder
    {
        // A company or department means ANY of the person's companies (company_employee, 2026-12-30): someone
        // working at City One Hotel and The7Hotel is in both lists. "none" is nobody's company at all.
        $table = $employees->getModel()->getTable();

        return $employees
            ->when($this->companyId === 'none', fn ($q) => $q->whereNull("{$table}.company_id"))
            // A membership, or the main company/department on the employee row itself: a row written by a bulk
            // update (no model events, so no membership yet) is never missed.
            ->when(is_int($this->companyId), fn ($q) => $q->where(fn ($w) => $w
                ->whereIn("{$table}.id", fn ($m) => $m->select('employee_id')->from('company_employee')->where('company_id', $this->companyId))
                ->orWhere("{$table}.company_id", $this->companyId)))
            ->when($this->departmentId !== null, fn ($q) => $q->where(fn ($w) => $w
                ->whereIn("{$table}.id", fn ($m) => $m->select('employee_id')->from('company_employee')->where('department_id', $this->departmentId))
                ->orWhere("{$table}.department_id", $this->departmentId)));
    }

    /**
     * The plain name, as a report's title prints it: "Camelot", "PROMOSEVEN › Finance",
     * "Unassigned (no company)", or null for everyone.
     */
    public function name(): ?string
    {
        if ($this->departmentId !== null) {
            return Department::query()->with('company:id,name')->find($this->departmentId)?->path() ?? "#{$this->departmentId}";
        }
        if ($this->companyId === 'none') {
            return 'Unassigned (no company)';
        }
        if (is_int($this->companyId)) {
            return Company::query()->whereKey($this->companyId)->value('name') ?? "#{$this->companyId}";
        }

        return null;
    }

    /** For a "filtered by" line: "Company: Camelot", "Department: PROMOSEVEN › Finance", or null. */
    public function label(): ?string
    {
        $name = $this->name();

        return match (true) {
            $name === null, $this->companyId === 'none' => $name,
            $this->departmentId !== null => "Department: {$name}",
            default => "Company: {$name}",
        };
    }

    /** For storing with an export, so the file says what it covered. */
    public function toArray(): array
    {
        return ['company_id' => $this->companyId, 'department_id' => $this->departmentId];
    }
}
