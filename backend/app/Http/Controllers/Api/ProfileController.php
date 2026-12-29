<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function updateAvatar(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if ($user->avatar_path && Storage::disk('public')->exists($user->avatar_path)) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);

        // Keep linked patient profile avatar synced if this user is a patient
        if ($user->patientProfile) {
            $user->patientProfile->update(['avatar_path' => $path]);
        }

        AuditLogService::log(
            $user,
            'profile.avatar_updated',
            'user',
            $user->id,
            "Mise à jour de la photo de profil ({$user->email})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'message' => 'Photo de profil mise à jour.',
            'user' => $user->fresh()->toSessionArray(),
            'avatar_url' => $user->fresh()->avatar_url,
        ]);
    }

    public function deleteAvatar(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->avatar_path && Storage::disk('public')->exists($user->avatar_path)) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->update(['avatar_path' => null]);

        if ($user->patientProfile) {
            $user->patientProfile->update(['avatar_path' => null]);
        }

        AuditLogService::log(
            $user,
            'profile.avatar_removed',
            'user',
            $user->id,
            "Suppression de la photo de profil ({$user->email})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'message' => 'Photo de profil supprimée.',
            'user' => $user->fresh()->toSessionArray(),
            'avatar_url' => null,
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Profil mis à jour.',
            'user' => $user->fresh()->toSessionArray(),
        ]);
    }

    public function updateStaffAvatar(Request $request, int $id): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        if (! in_array($actor->role, ['org_admin', 'clinic_admin', 'super_admin'], true)) {
            return response()->json(['message' => 'Action non autorisée.'], 403);
        }

        $targetQuery = User::where('id', $id);
        if ($actor->role !== 'super_admin') {
            $targetQuery->where('organization_id', $actor->organization_id);
        }
        $target = $targetQuery->firstOrFail();

        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if ($target->avatar_path && Storage::disk('public')->exists($target->avatar_path)) {
            Storage::disk('public')->delete($target->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $target->update(['avatar_path' => $path]);

        AuditLogService::log(
            $actor,
            'staff.avatar_updated',
            'user',
            $target->id,
            "Photo de profil mise à jour pour {$target->name}",
            $target->organization_id,
            $target->clinic_id,
            $request
        );

        return response()->json([
            'message' => "Photo mise à jour pour {$target->name}.",
            'avatar_url' => $target->fresh()->avatar_url,
            'user_id' => $target->id,
        ]);
    }

    public function deleteStaffAvatar(Request $request, int $id): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        if (! in_array($actor->role, ['org_admin', 'clinic_admin', 'super_admin'], true)) {
            return response()->json(['message' => 'Action non autorisée.'], 403);
        }

        $targetQuery = User::where('id', $id);
        if ($actor->role !== 'super_admin') {
            $targetQuery->where('organization_id', $actor->organization_id);
        }
        $target = $targetQuery->firstOrFail();

        if ($target->avatar_path && Storage::disk('public')->exists($target->avatar_path)) {
            Storage::disk('public')->delete($target->avatar_path);
        }

        $target->update(['avatar_path' => null]);

        return response()->json([
            'message' => "Photo supprimée pour {$target->name}.",
            'avatar_url' => null,
            'user_id' => $target->id,
        ]);
    }
}
