<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

class AuditLogService
{
    public static function log(
        ?User $user,
        string $action,
        string $entityType,
        ?int $entityId,
        string $description,
        ?int $organizationId = null,
        ?int $clinicId = null,
        ?Request $request = null
    ): AuditLog {
        return AuditLog::create([
            'organization_id' => $organizationId ?? $user?->organization_id,
            'clinic_id' => $clinicId ?? $user?->clinic_id,
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'Système',
            'user_role' => $user?->role ?? 'system',
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'description' => $description,
            'ip_address' => $request?->ip(),
        ]);
    }
}
