<?php

namespace App\Services\Devices;

use App\Contracts\BiometricDeviceDriver;
use App\Models\DeviceCommand;
use Illuminate\Support\Facades\Log;
use Promoseven\Biometric\Capability\Capability;
use Promoseven\Biometric\Exception\DeviceException;

/**
 * Restart before every operation (owner, 2026-12-01).
 *
 * "I prefer that we do restart on all devices before any operation, because before I was sometimes facing
 * some issue when I want to push something, I had to do restart first on several devices, and now this
 * happens on the read." The F18s here drift into a state that drops writes (4994/4995, ACKed deletes that
 * never happen) or sends unreadable reads, and a restart clears it every time (casebook DC-034, DC-036,
 * DC-052, DC-053, DC-054).
 *
 * Runs inside ProcessDeviceCommand, after the per-device lock is taken and before the command, so nothing
 * else talks to the terminal while it reboots. Rules:
 *
 *   - Only when the device's setting is on (`restart_before_operations`, on for every terminal by default).
 *   - Only where `device.restart` is CONFIRMED for that terminal's model (rule 9). A model never seen to
 *     restart (IMPLEMENTED or UNKNOWN: the C3 panels, the F22, the UA300 today) is left alone and the
 *     operation runs as before. One manual restart that works is what promotes it.
 *   - Not before a health check or a restart itself.
 *   - Not again within RECENT_MINUTES of the last restart, manual or automatic: the clock job and the read a
 *     second later restart once, and a retry after a failed restart does not restart again.
 *   - A terminal that cannot be reached fails the operation as unreachable (it would have anyway), with the
 *     row's normal retry. A terminal that ACKs the restart but never goes away, or does not come back within
 *     the restart service's wait, does not stop the operation: it runs, and its own result says what happened.
 */
class RestartBeforeOperation
{
    public const RECENT_MINUTES = 30;

    /** Commands that never restart first. */
    private const SKIP = [DeviceCommand::HEALTH_CHECK, DeviceCommand::RESTART_DEVICE];

    public function __construct(
        private readonly BiometricDeviceDriver $driver,
        private readonly DeviceRestartService $restarts,
    ) {}

    /**
     * Restarts the command's terminal when the rules above say so.
     *
     * @return array{note:string, raw:array<string,mixed>}|null  null = no restart was attempted
     *
     * @throws DeviceException when the terminal cannot be reached at all
     */
    public function prepare(DeviceCommand $command): ?array
    {
        $device = $command->device;

        if (in_array($command->command, self::SKIP, true)
            || ! ($device->restart_before_operations ?? false)
            || ($device->last_restart_at !== null && $device->last_restart_at->gt(now()->subMinutes(self::RECENT_MINUTES)))) {
            return null;
        }

        try {
            if (! $this->driver->capabilities($device)->isConfirmed(Capability::RESTART)) {
                return null;
            }
        } catch (\Throwable) {
            return null; // capabilities unknown: never restart on a guess
        }

        // DeviceRestartService stamps last_restart_at before it starts, so a failed restart is not repeated by
        // the retry that follows it.
        try {
            $result = $this->restarts->restart($device);
        } catch (DeviceException $e) {
            throw $e; // unreachable: the operation could not have run either
        } catch (\DomainException $e) {
            Log::channel('device')->warning('Restart before operation did not complete', [
                'device_id' => $device->id, 'command_id' => $command->id, 'command' => $command->command, 'message' => $e->getMessage(),
            ]);

            return ['note' => 'Tried to restart it first, but: '.$e->getMessage(), 'raw' => ['restart_first' => ['ok' => false, 'message' => $e->getMessage()]]];
        }

        $seconds = $result['raw']['seconds_until_back'] ?? null;

        return [
            'note' => 'Restarted first'.($seconds !== null ? " (answering again after about {$seconds} s)" : '').'.',
            'raw' => ['restart_first' => ['ok' => true, 'seconds_until_back' => $seconds]],
        ];
    }
}
