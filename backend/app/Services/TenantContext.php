<?php

namespace App\Services;

use App\Models\Clinic;
use App\Models\User;
use Illuminate\Http\Request;

class TenantContext
{
    public static function activeClinicId(Request $request): ?int
    {
        /** @var User|null $user */
        $user = $request->user();
        if (! $user || ! $user->organization_id) {
            return null;
        }

        $headerId = $request->header('X-Clinic-Id');
        if ($headerId && is_numeric($headerId)) {
            $exists = Clinic::where('id', (int) $headerId)
                ->where('organization_id', $user->organization_id)
                ->exists();
            if ($exists) {
                return (int) $headerId;
            }
        }

        if ($user->clinic_id) {
            return $user->clinic_id;
        }

        return Clinic::where('organization_id', $user->organization_id)->value('id');
    }

    public static function canAccessMedicalRecords(?User $user): bool
    {
        if (! $user) {
            return false;
        }
        return in_array($user->role, ['doctor', 'clinic_admin', 'org_admin'], true);
    }
}
