<?php

namespace Tests\Feature\Devices;

use App\Contracts\BiometricDeviceDriver;
use App\Models\Device;
use App\Models\DeviceCommand;
use App\Models\Tenant;
use App\Services\Devices\DeviceCommandBus;
use App\Services\Devices\DeviceRestartService;
use App\Support\Tenancy;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Promoseven\Biometric\Capability\Capability;
use Tests\TestCase;

/** Restart before every operation (owner, 2026-12-01; RestartBeforeOperation). */
class RestartBeforeOperationTest extends TestCase
{
    use RefreshDatabase;

    private Device $device;

    private FakeBiometricDriver $driver;

    protected function setUp(): void
    {
        parent::setUp();

        Tenancy::clear();
        $this->seed(DatabaseSeeder::class);
        Tenancy::clear();
        $tenant = Tenant::query()->firstOrFail();
        Tenancy::set($tenant->id);

        $this->device = Device::create([
            'tenant_id' => $tenant->id, 'name' => 'Gems WorkShop', 'model' => 'F18',
            'ip_address' => '192.0.2.26', 'port' => 4370, 'protocol' => Device::PROTOCOL_BINARY,
            'timezone' => '+03:00', 'is_active' => true,
        ])->fresh();

        $this->driver = new FakeBiometricDriver;
        $this->driver->downForPings = 4;
        $this->app->instance(BiometricDeviceDriver::class, $this->driver);
        $this->app->instance(DeviceRestartService::class, new DeviceRestartService($this->driver, fn (int $s) => null));
    }

    private function operate(string $command): DeviceCommand
    {
        return app(DeviceCommandBus::class)->dispatch($this->device->fresh(), $command)->fresh();
    }

    public function test_a_new_terminal_has_it_on_and_an_operation_restarts_first_and_says_so(): void
    {
        $this->assertTrue($this->device->restart_before_operations);

        $cmd = $this->operate(DeviceCommand::SYNC_TIME);

        $this->assertSame(DeviceCommand::STATUS_SUCCEEDED, $cmd->status);
        $this->assertSame(1, $this->driver->restarts);
        $this->assertStringStartsWith('Restarted first (answering again after about', $cmd->message);
        $this->assertTrue($cmd->raw_response['restart_first']['ok']);
        $this->assertNotNull($this->device->fresh()->last_restart_at);
    }

    public function test_within_thirty_minutes_of_a_restart_it_does_not_restart_again(): void
    {
        $this->operate(DeviceCommand::SYNC_TIME);
        $second = $this->operate(DeviceCommand::SYNC_TIME);

        $this->assertSame(1, $this->driver->restarts);
        $this->assertStringNotContainsString('Restarted first', $second->message);

        $this->travel(31)->minutes();
        $this->operate(DeviceCommand::SYNC_TIME);
        $this->assertSame(2, $this->driver->restarts);
    }

    public function test_switched_off_or_a_health_check_never_restarts(): void
    {
        $this->operate(DeviceCommand::HEALTH_CHECK);
        $this->assertSame(0, $this->driver->restarts);

        $this->device->update(['restart_before_operations' => false]);
        $this->operate(DeviceCommand::SYNC_TIME);
        $this->assertSame(0, $this->driver->restarts);
    }

    public function test_a_model_where_restarting_is_not_confirmed_is_left_alone(): void
    {
        $this->driver->capabilityOverrides = [Capability::RESTART => Capability::IMPLEMENTED];

        $cmd = $this->operate(DeviceCommand::SYNC_TIME);

        $this->assertSame(DeviceCommand::STATUS_SUCCEEDED, $cmd->status);
        $this->assertSame(0, $this->driver->restarts);
        $this->assertNull($this->device->fresh()->last_restart_at);
    }

    public function test_a_restart_that_never_happens_does_not_stop_the_operation(): void
    {
        $this->driver->downForPings = 0; // ACKs but never goes away

        $cmd = $this->operate(DeviceCommand::SYNC_TIME);

        $this->assertSame(DeviceCommand::STATUS_SUCCEEDED, $cmd->status);
        $this->assertStringStartsWith('Tried to restart it first, but:', $cmd->message);
        $this->assertFalse($cmd->raw_response['restart_first']['ok']);
    }

    public function test_the_edit_form_can_switch_it_off(): void
    {
        $admin = \App\Models\User::withoutGlobalScopes()->firstOrFail();

        $this->actingAs($admin, 'sanctum')->putJson("/api/devices/{$this->device->id}", [
            'name' => 'Gems WorkShop', 'ip_address' => '192.0.2.26', 'port' => 4370, 'protocol' => 'binary',
            'restart_before_operations' => false,
        ])->assertOk()->assertJsonPath('data.restart_before_operations', false);

        $this->assertFalse($this->device->fresh()->restart_before_operations);
    }
}
