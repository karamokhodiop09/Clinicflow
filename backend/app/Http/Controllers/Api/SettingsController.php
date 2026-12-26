<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Clinic;
use App\Models\ClinicSetting;
use App\Models\Service;
use App\Services\AuditLogService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SettingsController extends Controller
{
    public function clinics(Request $request): JsonResponse
    {
        $orgId = $request->user()->organization_id;
        return response()->json([
            'clinics' => Clinic::where('organization_id', $orgId)->orderByDesc('is_main')->get(),
        ]);
    }

    public function storeClinic(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! in_array($user->role, ['org_admin', 'clinic_admin'], true)) {
            return response()->json(['message' => 'Action réservée à l’administrateur.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:40'],
            'email' => ['nullable', 'email'],
            'opening_hours' => ['nullable', 'string', 'max:100'],
        ]);

        $slug = Str::slug($data['name']);
        if (Clinic::where('slug', $slug)->exists()) {
            $slug .= '-' . Str::random(4);
        }

        $clinic = Clinic::create([
            'organization_id' => $user->organization_id,
            'name' => $data['name'],
            'slug' => $slug,
            'code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $data['city']), 0, 3) ?: 'CLN'),
            'city' => $data['city'],
            'address' => $data['address'],
            'phone' => $data['phone'],
            'email' => $data['email'] ?? null,
            'opening_hours' => $data['opening_hours'] ?? '08h00 - 18h00',
            'is_main' => false,
            'is_active' => true,
        ]);

        ClinicSetting::create(['clinic_id' => $clinic->id]);

        Service::create([
            'organization_id' => $user->organization_id,
            'clinic_id' => $clinic->id,
            'name' => 'Médecine générale',
            'code' => 'MEDGEN',
            'prefix' => 'A',
            'duration_minutes' => 20,
            'price_fcfa' => 10000,
        ]);

        $user->clinics()->attach($clinic->id);

        AuditLogService::log($user, 'clinic.created', 'clinic', $clinic->id, "Ajout établissement {$clinic->name} ({$clinic->city})", $user->organization_id, $clinic->id, $request);

        return response()->json(['clinic' => $clinic], 201);
    }

    public function getSettings(Request $request): JsonResponse
    {
        $clinicId = TenantContext::activeClinicId($request);
        $settings = ClinicSetting::firstOrCreate(['clinic_id' => $clinicId]);
        return response()->json(['settings' => $settings]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $clinicId = TenantContext::activeClinicId($request);
        $settings = ClinicSetting::firstOrCreate(['clinic_id' => $clinicId]);

        $data = $request->validate([
            'reminder_hours_before_1' => ['integer', 'min:1', 'max:72'],
            'reminder_hours_before_2' => ['integer', 'min:1', 'max:24'],
            'cancellation_notice_hours' => ['integer', 'min:0', 'max:48'],
            'delay_alert_threshold_minutes' => ['integer', 'min:5', 'max:120'],
            'auto_sms_reminders' => ['boolean'],
            'auto_whatsapp_reminders' => ['boolean'],
            'auto_email_reminders' => ['boolean'],
        ]);

        $settings->update($data);
        return response()->json(['settings' => $settings->fresh()]);
    }
}
