<?php

namespace Tests\Feature\Api;

use App\Models\Company;
use App\Models\Device;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Tenancy;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** The Companies page's map (owner, 2026-12-01): a location label, a map point, and terminals online. */
class CompanyLocationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_company_keeps_its_location_and_point_and_says_how_many_terminals_are_online(): void
    {
        Tenancy::clear();
        $tenant = Tenant::create(['name' => 'Acme', 'slug' => 'acme']);
        $this->seed(RolesAndPermissionsSeeder::class);
        RolesAndPermissionsSeeder::seedTenantRoles($tenant);
        Tenancy::set($tenant->id);
        $admin = User::withoutGlobalScopes()->create(['name' => 'A', 'email' => 'a@acme.test', 'password' => 'secret-pass-1',
            'tenant_id' => $tenant->id, 'is_active' => true, 'email_verified_at' => now()]);
        $admin->syncRoles(['tenant-admin']);
        $hotel = Company::create(['name' => 'The7Hotel']);
        Device::create(['name' => 'Lobby', 'ip_address' => '192.0.2.1', 'port' => 4370, 'protocol' => Device::PROTOCOL_BINARY, 'is_active' => true, 'company_id' => $hotel->id, 'health_status' => Device::HEALTH_ONLINE]);
        Device::create(['name' => 'Back', 'ip_address' => '192.0.2.2', 'port' => 4370, 'protocol' => Device::PROTOCOL_BINARY, 'is_active' => true, 'company_id' => $hotel->id, 'health_status' => Device::HEALTH_OFFLINE]);
        Tenancy::clear();

        $this->actingAs($admin, 'sanctum')->putJson("/api/companies/{$hotel->id}", [
            'name' => 'The7Hotel', 'location' => 'Juffair, Manama', 'latitude' => 26.2133, 'longitude' => 50.6047,
        ])->assertOk();

        $row = collect($this->actingAs($admin, 'sanctum')->getJson('/api/companies')->assertOk()->json('data'))->firstWhere('id', $hotel->id);
        $this->assertSame('Juffair, Manama', $row['location']);
        $this->assertEqualsWithDelta(26.2133, $row['latitude'], 1e-6);
        $this->assertEqualsWithDelta(50.6047, $row['longitude'], 1e-6);
        $this->assertSame(1, (int) $row['devices_online_count']);

        // A point is both numbers or neither, and a real place.
        $this->actingAs($admin, 'sanctum')->putJson("/api/companies/{$hotel->id}", ['latitude' => 26.2])
            ->assertUnprocessable()->assertJsonValidationErrors('longitude');
        $this->actingAs($admin, 'sanctum')->putJson("/api/companies/{$hotel->id}", ['latitude' => 99, 'longitude' => 50])
            ->assertUnprocessable()->assertJsonValidationErrors('latitude');

        // Cleared.
        $this->actingAs($admin, 'sanctum')->putJson("/api/companies/{$hotel->id}", ['location' => null, 'latitude' => null, 'longitude' => null])->assertOk();
        $this->assertNull($hotel->fresh()->latitude);
    }
}
