<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\AttendanceLog
 */
class AttendanceLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_id' => $this->employee_id,
            'employee_name' => $this->whenLoaded('employee', fn () => $this->employee?->fullName()),
            // The person's photo beside their name on the Attendance page (owner, 2026-11-05).
            'employee_photo_url' => $this->whenLoaded('employee', fn () => $this->employee?->photo_url),
            /*
             * Two numbers, kept apart (2026-10-22). `employee_code` is the person's
             * Personnel ID — null for a punch matched to nobody. `device_user_id` is the
             * number the TERMINAL recorded the punch under, which differs whenever a
             * terminal could not move someone to their Personnel ID (Monir: 230 on
             * Camelot). Until 2026-10-22 `employee_code` carried the terminal number,
             * so the screen's "Code" column showed 230 for him.
             */
            'employee_code' => $this->whenLoaded('employee', fn () => $this->employee?->employee_code),
            'device_user_id' => $this->device_user_id,
            // Set only when device_user_id was replaced by the CPR (2026-11-05): what the
            // terminal actually recorded.
            'original_device_user_id' => $this->original_device_user_id,
            'device_id' => $this->device_id,
            'device_name' => $this->whenLoaded('device', fn () => $this->device?->name),
            // Punched on another company's terminal: "From Promoseven" beside the name (owner, 2026-12-01).
            'guest_company_name' => $this->when(
                $this->relationLoaded('employee') && $this->relationLoaded('device'),
                fn () => \App\Services\Attendance\PunchLogQuery::guestCompanyName($this->resource, $request->input('company_id')),
            ),
            // Works at several places (2026-12-30): every company's name, only when more than one.
            'employee_companies' => $this->when(
                $this->relationLoaded('employee') && $this->employee?->relationLoaded('companies') && $this->employee->companies->count() > 1,
                fn () => $this->employee->companies->sortByDesc(fn ($c) => (int) $c->pivot->is_primary)->pluck('name')->values()->all(),
            ),
            // Whether this user may open the person (a limited user sees a visitor's punch, not their file).
            'employee_visible' => $this->when($this->relationLoaded('employee'), fn () => $this->employee !== null
                && (($ids = \App\Support\CompanyAccess::ids()) === null || in_array((int) $this->employee->company_id, $ids, true))),
            'punched_at' => $this->punched_at?->toIso8601String(),
            'verify_method' => $this->verify_method,
            'status' => $this->status,
            // Unmatched punches only: the terminal's own name for the PIN and whether
            // it was claimed/ignored at adoption. NOT an employee — see
            // AttendanceController::attachTerminalNames().
            'terminal_user_name' => $this->when($this->employee_id === null, fn () => $this->terminal_user_name),
            'terminal_user_status' => $this->when($this->employee_id === null, fn () => $this->terminal_user_status),
        ];
    }
}
