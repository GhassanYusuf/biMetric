<?php

namespace Tests\Feature\Api;

use App\Models\Tenant;
use App\Models\User;
use App\Support\Tenancy;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Guided tours (owner, 2026-11-29): which ones a person has seen is kept on the user. */
class GuidedToursTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_seen_tour_is_kept_on_the_user_and_returned_with_them(): void
    {
        Tenancy::clear();
        $tenant = Tenant::create(['name' => 'Acme', 'slug' => 'acme']);
        $this->seed(RolesAndPermissionsSeeder::class);
        RolesAndPermissionsSeeder::seedTenantRoles($tenant);
        Tenancy::set($tenant->id);
        $u = User::withoutGlobalScopes()->create(['name' => 'A', 'email' => 'a@acme.test', 'password' => 'secret-pass-1',
            'tenant_id' => $tenant->id, 'is_active' => true, 'email_verified_at' => now()]);
        $u->syncRoles(['employee']);
        Tenancy::clear();

        $this->actingAs($u, 'sanctum')->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.tours_seen', []);
        $this->actingAs($u, 'sanctum')->postJson('/api/auth/tours/menu')->assertOk()->assertJsonPath('data.tours_seen', ['menu']);
        $this->actingAs($u, 'sanctum')->postJson('/api/auth/tours/employees')->assertOk();
        $this->actingAs($u, 'sanctum')->postJson('/api/auth/tours/menu')->assertOk()->assertJsonPath('data.tours_seen', ['menu', 'employees']);
        $this->actingAs($u, 'sanctum')->postJson('/api/auth/tours/Not_A_Key!')->assertNotFound();
        $this->assertSame(['menu', 'employees'], $u->fresh()->tours_seen);
    }
}
