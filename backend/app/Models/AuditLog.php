<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    protected $fillable = [
        'organization_id', 'clinic_id', 'user_id', 'user_name', 'user_role',
        'action', 'entity_type', 'entity_id', 'description', 'ip_address',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['organization', 'clinic']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'organization_name' => $this->organization?->name,
            'clinic_id' => $this->clinic_id,
            'clinic_name' => $this->clinic?->name,
            'user_id' => $this->user_id,
            'user_name' => $this->user_name,
            'user_role' => $this->user_role,
            'action' => $this->action,
            'entity_type' => $this->entity_type,
            'entity_id' => $this->entity_id,
            'description' => $this->description,
            'ip_address' => $this->ip_address,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
