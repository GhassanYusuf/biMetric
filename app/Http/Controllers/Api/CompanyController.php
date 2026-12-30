<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\Company\StoreCompanyRequest;
use App\Http\Requests\Api\Company\UpdateCompanyRequest;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use App\Models\Employee;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

/**
 * Companies (2026-11-03). Until then a company was a department with no parent and was
 * served by DepartmentController; the rules carried over: same permissions
 * (departments.view / departments.manage), and a company still holding people or
 * departments is not deleted.
 */
class CompanyController extends Controller
{
    public function index(): JsonResponse
    {
        $this->authorize('viewAny', Company::class);

        // employees_count is everyone (the delete guard needs it); current_count leaves out
        // the resigned, as the employee list does by default (2026-11-03: the tree said 117
        // beside PROMOSEVEN while its list said 111).
        $companies = Company::query()
            ->withCount([
                'departments', 'employees', 'employees as current_count' => fn ($q) => $q->notResignedNow(),
                // Its terminals by their Active switch (owner, 2026-11-11: "the number of devices
                // that are active and inactive in the company card").
                'devices as devices_active_count' => fn ($q) => $q->where('is_active', true),
                'devices as devices_inactive_count' => fn ($q) => $q->where('is_active', false),
                // Active and answering health checks (2026-12-01, the new card's "1 terminal online").
                'devices as devices_online_count' => fn ($q) => $q->where('is_active', true)->where('health_status', \App\Models\Device::HEALTH_ONLINE),
            ])
            ->with('manager:id,name')
            ->orderBy('name')
            ->get();

        // The tree's "Unassigned" node: people in no company.
        return ApiResponse::success(CompanyResource::collection($companies), 'Companies retrieved.', [
            'unassigned_count' => Employee::query()->whereNull('company_id')->count(),
            'unassigned_current_count' => Employee::query()->whereNull('company_id')->notResignedNow()->count(),
            // People counted in more than one company (2026-12-30): what the tree's "All" takes off its sum of
            // company counts, so a person at two places is counted once there.
            'overlap_count' => $this->overlap(false),
            'overlap_current_count' => $this->overlap(true),
        ]);
    }

    public function store(StoreCompanyRequest $request): JsonResponse
    {
        $this->authorize('create', Company::class);

        $company = Company::create($request->validated())->loadCount(['departments', 'employees']);

        return ApiResponse::created(new CompanyResource($company), 'Company created.');
    }

    public function show(Company $company): JsonResponse
    {
        $this->authorize('view', $company);

        return ApiResponse::success(
            new CompanyResource($company->loadCount(['departments', 'employees'])->load('manager:id,name')),
            'Company retrieved.',
        );
    }

    public function update(UpdateCompanyRequest $request, Company $company): JsonResponse
    {
        $this->authorize('update', $company);

        $oldName = $company->name;
        $company->update($request->validated());

        // The free-text `department` of people placed directly in the company follows the name.
        if ($company->name !== $oldName) {
            Employee::query()
                ->where('company_id', $company->id)
                ->whereNull('department_id')
                ->where('department', $oldName)
                ->update(['department' => $company->name]);
        }

        return ApiResponse::success(new CompanyResource($company->loadCount(['departments', 'employees'])), 'Company updated.');
    }

    /**
     * Sets or replaces the company's logo (owner, 2026-11-11), on its own endpoint like an
     * employee's photo: a file cannot ride the JSON PUT. Stored on the public disk.
     */
    public function uploadLogo(\Illuminate\Http\Request $request, Company $company): JsonResponse
    {
        $this->authorize('update', $company);

        $request->validate(['logo' => ['required', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048']]);

        if ($company->logo_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($company->logo_path);
        }
        $company->forceFill(['logo_path' => $request->file('logo')->store('company-logos', 'public')])->save();

        return ApiResponse::success(new CompanyResource($company->loadCount(['departments', 'employees'])), "{$company->name}'s logo saved.");
    }

    public function removeLogo(Company $company): JsonResponse
    {
        $this->authorize('update', $company);

        if ($company->logo_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($company->logo_path);
            $company->forceFill(['logo_path' => null])->save();
        }

        return ApiResponse::success(new CompanyResource($company->loadCount(['departments', 'employees'])), "{$company->name}'s logo removed.");
    }

    public function destroy(Company $company): JsonResponse
    {
        $this->authorize('delete', $company);

        $people = $company->employees()->count();
        $departments = $company->departments()->count();
        if ($people > 0 || $departments > 0) {
            $what = array_filter([
                $people > 0 ? sprintf('%d employee%s', $people, $people === 1 ? '' : 's') : null,
                $departments > 0 ? sprintf('%d department%s', $departments, $departments === 1 ? '' : 's') : null,
            ]);

            return ApiResponse::error(
                sprintf('%s still has %s. Move them elsewhere first.', $company->name, implode(' and ', $what)),
                [],
                409,
            );
        }

        $company->delete();

        return ApiResponse::success(null, 'Company removed.');
    }

    /** Extra memberships beyond each person's first, among the employees this user can see (2026-12-30). */
    private function overlap(bool $currentOnly): int
    {
        $ids = Employee::query()->when($currentOnly, fn ($q) => $q->notResignedNow())->select('id');

        return (int) \Illuminate\Support\Facades\DB::table('company_employee')->whereIn('employee_id', $ids)
            ->selectRaw('COUNT(*) - COUNT(DISTINCT employee_id) AS extra')->value('extra');
    }
}
