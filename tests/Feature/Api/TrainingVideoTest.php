<?php

namespace Tests\Feature\Api;

use App\Http\Controllers\Api\TrainingVideoController;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Tenancy;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** The staff training video shown after every sign-in (owner, 2026-11-29). */
class TrainingVideoTest extends TestCase
{
    use RefreshDatabase;

    private function user(): User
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

        return $u;
    }

    public function test_no_video_placed_means_not_available(): void
    {
        Storage::fake('local');
        $this->actingAs($this->user(), 'sanctum')->getJson('/api/auth/training-video')
            ->assertOk()->assertJsonPath('data.available', false)->assertJsonPath('data.url', null);
    }

    public function test_a_signed_in_user_gets_a_signed_link_that_streams_the_file(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put(TrainingVideoController::PATH, 'not-really-a-video');

        $url = $this->actingAs($this->user(), 'sanctum')->getJson('/api/auth/training-video')
            ->assertOk()->assertJsonPath('data.available', true)->json('data.url');

        $this->assertStringStartsWith('/api/auth/training-video/file?', $url);
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'video/mp4');
    }

    public function test_the_file_refuses_without_a_valid_signature_and_the_link_needs_a_sign_in(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put(TrainingVideoController::PATH, 'x');

        $this->get('/api/auth/training-video/file')->assertForbidden();
        $this->get('/api/auth/training-video/file?expires=9999999999&signature=forged')->assertForbidden();
        $this->getJson('/api/auth/training-video')->assertUnauthorized();
    }
}
