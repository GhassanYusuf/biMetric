<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Company
 */
class CompanyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'name' => $this->name,
            'code' => $this->code,
            // The company's logo (2026-11-11); null = none, the screens show initials.
            'logo_url' => $this->logo_path ? \Illuminate\Support\Facades\Storage::disk('public')->url($this->logo_path) : null,
            'manager_id' => $this->manager_id === null ? null : (int) $this->manager_id,
            'manager_name' => $this->whenLoaded('manager', fn () => $this->manager?->name),
            'departments_count' => $this->whenCounted('departments'),
            // Everyone in the company, its departments included: an employee row carries company_id.
            'employees_count' => $this->whenCounted('employees'),
            // The same, without the resigned (what the employee list shows by default).
            'current_count' => $this->whenCounted('current'),
            // Its terminals, by their Active switch (2026-11-11).
            'devices_active_count' => $this->whenCounted('devices_active'),
            'devices_inactive_count' => $this->whenCounted('devices_inactive'),
            // Terminals answering health checks now (2026-12-01): "1 terminal online" on the card.
            'devices_online_count' => $this->whenCounted('devices_online'),
            // Where it is (2026-12-01), for the card's map. Null = not set.
            'location' => $this->location,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
