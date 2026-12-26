<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Clinic;
use App\Models\ClinicSetting;
use App\Models\Organization;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Identifiants invalides.'], 401);
        }

        if (! $user->is_active) {
            return response()->json(['message' => 'Ce compte a été désactivé.'], 403);
        }

        $token = $user->createToken('clinicflow-web')->plainTextToken;

        AuditLogService::log(
            $user,
            'auth.login',
            'user',
            $user->id,
            "Connexion réussie ({$user->email})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'token' => $token,
            'user' => $user->toSessionArray(),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        return response()->json([
            'user' => $user->toSessionArray(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['message' => 'Déconnexion réussie.']);
    }

    public function registerClinic(Request $request): JsonResponse
    {
        $data = $request->validate([
            'organization_name' => ['required', 'string', 'max:255'],
            'clinic_name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:40'],
            'admin_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email', 'unique:organizations,email'],
            'password' => ['required', 'string', 'min:8'],
            'plan_slug' => ['nullable', 'string'],
        ]);

        $result = DB::transaction(function () use ($data, $request) {
            $plan = SubscriptionPlan::where('slug', $data['plan_slug'] ?? 'standard')->first()
                ?? SubscriptionPlan::firstOrFail();

            $orgSlug = Str::slug($data['organization_name']) . '-' . Str::random(4);
            $org = Organization::create([
                'name' => $data['organization_name'],
                'slug' => $orgSlug,
                'email' => $data['email'],
                'phone' => $data['phone'],
                'address' => $data['address'] ?? $data['city'],
                'city' => $data['city'],
                'country' => 'Sénégal',
                'status' => 'trial',
            ]);

            $clinicSlug = Str::slug($data['clinic_name']);
            if (Clinic::where('slug', $clinicSlug)->exists()) {
                $clinicSlug .= '-' . Str::random(4);
            }

            $clinic = Clinic::create([
                'organization_id' => $org->id,
                'name' => $data['clinic_name'],
                'slug' => $clinicSlug,
                'code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $data['city']), 0, 3) ?: 'CLN') . '1',
                'city' => $data['city'],
                'address' => $data['address'] ?? $data['city'],
                'phone' => $data['phone'],
                'email' => $data['email'],
                'opening_hours' => '08h00 - 18h00',
                'is_main' => true,
                'is_active' => true,
            ]);

            ClinicSetting::create(['clinic_id' => $clinic->id]);

            Service::create([
                'organization_id' => $org->id,
                'clinic_id' => $clinic->id,
                'name' => 'Médecine générale',
                'code' => 'MEDGEN',
                'prefix' => 'A',
                'duration_minutes' => 20,
                'price_fcfa' => 10000,
                'color' => '#14B8A6',
            ]);

            $user = User::create([
                'organization_id' => $org->id,
                'clinic_id' => $clinic->id,
                'name' => $data['admin_name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => $data['password'],
                'role' => 'org_admin',
                'is_active' => true,
            ]);

            $user->clinics()->attach($clinic->id);

            Subscription::create([
                'organization_id' => $org->id,
                'plan_id' => $plan->id,
                'amount_fcfa' => $plan->price_fcfa,
                'addons_amount_fcfa' => 0,
                'total_fcfa' => $plan->price_fcfa,
                'status' => 'trial',
                'starts_at' => now()->toDateString(),
                'expires_at' => now()->addDays(14)->toDateString(),
                'grace_ends_at' => now()->addDays(21)->toDateString(),
                'auto_renew' => true,
            ]);

            AuditLogService::log(
                $user,
                'organization.created',
                'organization',
                $org->id,
                "Création de l'organisation {$org->name} et du site {$clinic->name}",
                $org->id,
                $clinic->id,
                $request
            );

            $token = $user->createToken('clinicflow-web')->plainTextToken;
            return ['user' => $user, 'token' => $token];
        });

        return response()->json([
            'token' => $result['token'],
            'user' => $result['user']->toSessionArray(),
        ], 201);
    }

    public function registerPatient(Request $request): JsonResponse
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'birth_date' => ['nullable', 'date'],
            'clinic_slug' => ['nullable', 'string'],
        ]);

        $clinic = Clinic::where('slug', $data['clinic_slug'] ?? 'clinique-dakar')->first()
            ?? Clinic::firstOrFail();

        $result = DB::transaction(function () use ($data, $clinic) {
            $user = User::create([
                'organization_id' => $clinic->organization_id,
                'clinic_id' => $clinic->id,
                'name' => trim("{$data['first_name']} {$data['last_name']}"),
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => $data['password'],
                'role' => 'patient',
                'is_active' => true,
            ]);

            $nextSeq = Patient::where('organization_id', $clinic->organization_id)->count() + 1;
            $recordNumber = 'PAT-' . str_pad((string) $nextSeq, 6, '0', STR_PAD_LEFT);

            Patient::create([
                'organization_id' => $clinic->organization_id,
                'primary_clinic_id' => $clinic->id,
                'user_id' => $user->id,
                'record_number' => $recordNumber,
                'first_name' => $data['first_name'],
                'last_name' => $data['last_name'],
                'birth_date' => $data['birth_date'] ?? null,
                'gender' => 'M',
                'phone' => $data['phone'],
                'email' => $data['email'],
                'city' => $clinic->city,
                'consent_shared_record' => true,
            ]);

            $token = $user->createToken('clinicflow-patient')->plainTextToken;
            return ['user' => $user, 'token' => $token];
        });

        return response()->json([
            'token' => $result['token'],
            'user' => $result['user']->toSessionArray(),
        ], 201);
    }
}
