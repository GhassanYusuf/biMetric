<?php

namespace Tests\Feature\Api;

use App\Models\AttendanceLog;
use App\Models\Company;
use App\Models\Department;
use App\Models\Device;
use App\Models\Employee;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Attendance\AttendanceSummaryService;
use App\Services\Employees\EmployeeCompanies;
use App\Services\Reports\PayrollReport;
use App\Support\CompanyAccess;
use App\Support\OrgScope;
use App\Support\Tenancy;
use Carbon\Carbon;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * One employee, several companies (owner, 2026-12-30): listed in each company, a department in each, each day
 * judged and counted by the company where it began (first punch to last punch, wherever they were), days with
 * no punch only in the main company, the person's own report the sum of the companies'.
 */
class MultiCompanyEmployeesTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;

    private User $admin;

    private Company $hotel;      // main company

    private Company $cityOne;

    private Department $frontOffice;

    private Department $kitchen;

    private Device $hotelGate;

    private Device $cityGate;

    private Employee $adel;

    protected function setUp(): void
    {
        parent::setUp();
        Tenancy::clear();
        CompanyAccess::forget();
        $this->tenant = Tenant::create(['name' => 'Acme', 'slug' => 'acme']);
        $this->seed(RolesAndPermissionsSeeder::class);
        RolesAndPermissionsSeeder::seedTenantRoles($this->tenant);
        Tenancy::set($this->tenant->id);

        $this->admin = User::withoutGlobalScopes()->create(['name' => 'A', 'email' => 'a@acme.test', 'password' => 'secret-pass-1',
            'tenant_id' => $this->tenant->id, 'is_active' => true, 'email_verified_at' => now()]);
        $this->admin->syncRoles(['tenant-admin']);

        $this->hotel = Company::create(['name' => 'The7Hotel']);
        $this->cityOne = Company::create(['name' => 'City One Hotel']);
        $this->frontOffice = Department::create(['name' => 'Front Office', 'company_id' => $this->hotel->id]);
        $this->kitchen = Department::create(['name' => 'Kitchen', 'company_id' => $this->cityOne->id]);
        $this->hotelGate = Device::create(['name' => 'Hotel gate', 'ip_address' => '192.0.2.1', 'port' => 4370, 'protocol' => Device::PROTOCOL_BINARY, 'is_active' => true, 'company_id' => $this->hotel->id]);
        $this->cityGate = Device::create(['name' => 'City gate', 'ip_address' => '192.0.2.2', 'port' => 4370, 'protocol' => Device::PROTOCOL_BINARY, 'is_active' => true, 'company_id' => $this->cityOne->id]);

        $this->adel = Employee::create(['name' => 'Adel', 'employee_code' => '831341467', 'is_active' => true, 'company_id' => $this->hotel->id, 'department_id' => $this->frontOffice->id]);
        EmployeeCompanies::sync($this->adel, [
            ['company_id' => $this->hotel->id, 'department_id' => $this->frontOffice->id],
            ['company_id' => $this->cityOne->id, 'department_id' => $this->kitchen->id],
        ], $this->hotel->id);
        Employee::create(['name' => 'Only Hotel', 'employee_code' => '2', 'is_active' => true, 'company_id' => $this->hotel->id]);
        Employee::create(['name' => 'Only City', 'employee_code' => '3', 'is_active' => true, 'company_id' => $this->cityOne->id]);
        Tenancy::clear();
    }

    protected function tearDown(): void
    {
        CompanyAccess::forget();
        parent::tearDown();
    }

    private function names(string $query): array
    {
        return collect($this->actingAs($this->admin, 'sanctum')->getJson("/api/employees?per_page=100&{$query}")->assertOk()->json('data'))
            ->pluck('name')->sort()->values()->all();
    }

    /** Company / department tags (owner, 2026-12-31): all of them, any of them, or exactly these companies. */
    public function test_place_tags_filter_all_any_and_exact(): void
    {
        $h = "places[]=c:{$this->hotel->id}";
        $c = "places[]=c:{$this->cityOne->id}";
        $this->assertSame(['Adel'], $this->names("{$h}&{$c}"), 'all is the default');
        $this->assertSame(['Adel', 'Only City', 'Only Hotel'], $this->names("{$h}&{$c}&places_match=any"));
        $this->assertSame(['Only Hotel'], $this->names("{$h}&places_match=exact"), 'Adel also works at City One');
        $this->assertSame(['Adel'], $this->names("{$h}&{$c}&places_match=exact"));
        $this->assertSame(['Adel'], $this->names("{$h}&places[]=d:{$this->kitchen->id}"), 'a department tag');
        // One department tag, "Only this company": in that department and at no other company.
        $this->assertSame(['Adel'], $this->names("places[]=d:{$this->kitchen->id}"));
        $this->assertSame([], $this->names("places[]=d:{$this->kitchen->id}&places_match=exact"), 'Adel also works at The7Hotel');
        $this->assertSame(['Adel', 'Only City', 'Only Hotel'], $this->names('places[]=x:1'), 'a malformed tag is ignored');
    }

    /** Bulk Companies… (owner, 2026-12-31): add another company, remove one, change the main one. */
    public function test_bulk_add_remove_and_change_main_company(): void
    {
        Tenancy::set($this->tenant->id);
        $onlyHotel = Employee::where('name', 'Only Hotel')->sole();
        $third = Company::create(['name' => 'Gems']);
        Tenancy::clear();
        $companies = function (Employee $e) {
            return \Illuminate\Support\Facades\DB::table('company_employee')->where('employee_id', $e->id)
                ->orderByDesc('is_primary')->orderBy('company_id')->pluck('company_id')->map(fn ($v) => (int) $v)->all();
        };
        $move = fn (array $body) => $this->actingAs($this->admin, 'sanctum')->postJson('/api/employees/bulk-move', ['ids' => [$this->adel->id, $onlyHotel->id], ...$body])->assertOk();

        // Add: both also at City One (Adel already is), into Kitchen; the main one is untouched.
        $move(['company_id' => $this->cityOne->id, 'department_id' => $this->kitchen->id, 'mode' => 'add'])->assertJsonPath('data.moved', 1)->assertJsonPath('data.already', 1);
        $this->assertSame([$this->hotel->id, $this->cityOne->id], $companies($onlyHotel));
        $this->assertSame($this->hotel->id, (int) $onlyHotel->fresh()->company_id);

        // Remove: not from the main company.
        $move(['company_id' => $this->hotel->id, 'mode' => 'remove'])->assertJsonPath('data.moved', 0)->assertJsonCount(2, 'data.is_main');
        $move(['company_id' => $this->cityOne->id, 'mode' => 'remove'])->assertJsonPath('data.moved', 2);
        $this->assertSame([$this->hotel->id], $companies($this->adel));

        // Change main, keeping the old one as another company.
        $move(['company_id' => $third->id, 'mode' => 'main', 'keep_old' => true])->assertJsonPath('data.moved', 2);
        $this->assertSame([$third->id, $this->hotel->id], $companies($this->adel));
        $this->assertSame($third->id, (int) $this->adel->fresh()->company_id);

        // Change main without keeping: they leave the old main company.
        $move(['company_id' => $this->cityOne->id, 'mode' => 'main'])->assertJsonPath('data.moved', 2);
        $this->assertSame([$this->cityOne->id, $this->hotel->id], $companies($this->adel), 'Gems left, The7Hotel stays an extra');
        $this->assertSame([$this->cityOne->id, $this->hotel->id], $companies($onlyHotel));
    }

    public function test_he_is_listed_in_each_of_his_companies_and_once_in_everyone(): void
    {
        $this->assertSame(['Adel', 'Only Hotel'], $this->names("company_id={$this->hotel->id}"));
        $this->assertSame(['Adel', 'Only City'], $this->names("company_id={$this->cityOne->id}"));
        $this->assertSame(['Adel'], $this->names("department_id={$this->kitchen->id}"));
        $this->assertSame(['Adel', 'Only City', 'Only Hotel'], $this->names(''));

        $row = collect($this->actingAs($this->admin, 'sanctum')->getJson('/api/employees?per_page=100')->json('data'))->firstWhere('name', 'Adel');
        $this->assertSame(['The7Hotel', 'City One Hotel'], array_column($row['companies'], 'name'), 'main company first');
        $this->assertTrue($row['companies'][0]['is_primary']);
        $this->assertSame($this->kitchen->id, $row['companies'][1]['department_id']);
        $this->assertSame('Kitchen', $row['companies'][1]['department_name'], 'for the Department column');
    }

    public function test_the_form_saves_and_removes_other_companies_and_checks_each_department(): void
    {
        $base = ['name' => 'Adel', 'employee_code' => '831341467', 'company_id' => $this->hotel->id, 'department_id' => $this->frontOffice->id];

        $this->actingAs($this->admin, 'sanctum')->putJson("/api/employees/{$this->adel->id}", $base + [
            'other_companies' => [['company_id' => $this->cityOne->id, 'department_id' => $this->frontOffice->id]],
        ])->assertUnprocessable()->assertJsonValidationErrors('other_companies.0.department_id');

        $this->actingAs($this->admin, 'sanctum')->putJson("/api/employees/{$this->adel->id}", $base + ['other_companies' => []])->assertOk();
        $this->assertSame([$this->hotel->id], $this->adel->fresh()->companyIds());

        $this->actingAs($this->admin, 'sanctum')->putJson("/api/employees/{$this->adel->id}", $base + [
            'other_companies' => [['company_id' => $this->cityOne->id, 'department_id' => $this->kitchen->id]],
        ])->assertOk()->assertJsonCount(2, 'data.companies');

        // A save that does not send other_companies (an older client, the integration API) keeps them.
        $this->actingAs($this->admin, 'sanctum')->putJson("/api/employees/{$this->adel->id}", $base)->assertOk();
        $this->assertSame([$this->hotel->id, $this->cityOne->id], $this->adel->fresh()->companyIds());
    }

    public function test_each_day_belongs_to_where_it_began_and_the_totals_add_up(): void
    {
        $tz = config('attendance.timezone');
        $punch = fn (Device $d, string $at) => AttendanceLog::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id, 'device_id' => $d->id, 'device_user_id' => '831341467', 'employee_id' => $this->adel->id,
            'punched_at' => Carbon::parse($at, $tz)->utc(), 'verify_method' => 1, 'status' => 0,
        ]);
        // Mon 2026-12-07: all day at the hotel. Tue 08: in at City One, out at the hotel (one day, 9 h).
        $punch($this->hotelGate, '2026-12-07 09:00');
        $punch($this->hotelGate, '2026-12-07 18:00');
        $punch($this->cityGate, '2026-12-08 09:00');
        $punch($this->hotelGate, '2026-12-08 18:00');
        // Wed 09: no punch at all.

        Tenancy::set($this->tenant->id);
        $from = '2026-12-07';
        $to = '2026-12-09';
        $hotel = collect(app(PayrollReport::class)->build($from, $to, new OrgScope($this->hotel->id))['rows'])->firstWhere('name', 'Adel');
        $city = collect(app(PayrollReport::class)->build($from, $to, new OrgScope($this->cityOne->id))['rows'])->firstWhere('name', 'Adel');
        $all = app(AttendanceSummaryService::class)->summary($this->adel->fresh(), $from, $to);
        Tenancy::clear();

        // The hotel: Monday (9 h) and the absence on Wednesday; never Tuesday.
        $this->assertSame(1, $hotel['present_days']);
        $this->assertSame(1, $hotel['absent_days']);
        // City One: Tuesday only, its full in-to-out, and no absence (that is the main company's).
        $this->assertSame(1, $city['present_days']);
        $this->assertSame(0, $city['absent_days']);
        $this->assertEquals(9.0, (float) collect($all['daily'])->firstWhere('date', '2026-12-08')['hours']);
        // His own report: every day once, the sum of the two.
        $this->assertSame(['2026-12-07', '2026-12-08', '2026-12-09'], array_column($all['daily'], 'date'));
        $this->assertEqualsWithDelta($hotel['total_payroll_hours'] + $city['total_payroll_hours'], $all['total_payroll_hours'], 0.01);
        $this->assertSame(['The7Hotel', 'City One Hotel'], $hotel['companies']);
    }

    public function test_a_user_limited_to_one_of_his_companies_sees_him_and_his_visit_is_not_a_visit(): void
    {
        Tenancy::set($this->tenant->id);
        $finance = User::withoutGlobalScopes()->create(['name' => 'F', 'email' => 'f@acme.test', 'password' => 'secret-pass-1',
            'tenant_id' => $this->tenant->id, 'is_active' => true, 'email_verified_at' => now()]);
        $finance->syncRoles(['hr-manager']);
        DB::table('user_companies')->insert(['user_id' => $finance->id, 'company_id' => $this->cityOne->id, 'created_at' => now(), 'updated_at' => now()]);
        AttendanceLog::withoutGlobalScopes()->create(['tenant_id' => $this->tenant->id, 'device_id' => $this->cityGate->id, 'device_user_id' => '831341467',
            'employee_id' => $this->adel->id, 'punched_at' => now()->subHour(), 'verify_method' => 1, 'status' => 0]);
        Tenancy::clear();
        CompanyAccess::forget();

        $names = collect($this->actingAs($finance, 'sanctum')->getJson('/api/employees?per_page=100')->assertOk()->json('data'))->pluck('name')->sort()->values()->all();
        $this->assertSame(['Adel', 'Only City'], $names);

        CompanyAccess::forget();
        $this->app['auth']->forgetGuards();
        $log = collect($this->actingAs($this->admin, 'sanctum')->getJson("/api/attendance?company_id={$this->cityOne->id}")->assertOk()->json('data'))->firstWhere('employee_name', 'Adel');
        $this->assertNull($log['guest_company_name'], 'City One is one of his companies: no "From The7Hotel" label');
        $this->assertSame(['The7Hotel', 'City One Hotel'], $log['employee_companies']);
    }

    public function test_a_merged_records_company_becomes_an_extra_company_of_the_kept_one(): void
    {
        Tenancy::set($this->tenant->id);
        $keeper = Employee::create(['name' => 'Ali', 'employee_code' => '10', 'is_active' => true, 'company_id' => $this->hotel->id]);
        $dup = Employee::create(['name' => 'ALI', 'employee_code' => '11-32', 'is_active' => true, 'company_id' => $this->cityOne->id, 'department_id' => $this->kitchen->id]);
        Tenancy::clear();

        $this->actingAs($this->admin, 'sanctum')->postJson('/api/employees/merge', ['keep_id' => $keeper->id, 'merge_ids' => [$dup->id]])->assertOk();

        $this->assertSame([$this->hotel->id, $this->cityOne->id], $keeper->fresh()->companyIds());
        $this->assertSame($this->hotel->id, (int) $keeper->fresh()->company_id, 'the kept record stays in its main company');
        $this->assertSame($this->kitchen->id, (int) DB::table('company_employee')->where('employee_id', $keeper->id)->where('company_id', $this->cityOne->id)->value('department_id'));
    }
}
