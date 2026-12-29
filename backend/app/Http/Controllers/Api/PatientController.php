<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\MedicalDocument;
use App\Models\Patient;
use App\Services\AuditLogService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PatientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $search = $request->query('search');
        $birthDate = $request->query('birth_date');
        $perPage = min((int) $request->query('per_page', 30), 100);

        $query = Patient::with('primaryClinic')
            ->withCount(['consultations', 'appointments'])
            ->where('organization_id', $user->organization_id);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('record_number', 'like', "%{$search}%");
            });
        }

        if ($birthDate) {
            $query->whereDate('birth_date', $birthDate);
        }

        $includeMedical = TenantContext::canAccessMedicalRecords($user);
        $patients = $query->orderByDesc('id')->limit($perPage)->get()
            ->map(fn (Patient $p) => $p->toApiArray($includeMedical));

        return response()->json(['patients' => $patients]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['required', 'string', 'max:120'],
            'birth_date' => ['required', 'date'],
            'gender' => ['required', 'in:M,F,O'],
            'phone' => ['required', 'string', 'max:40'],
            'email' => ['nullable', 'email'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'blood_group' => ['nullable', 'string', 'max:10'],
            'allergies' => ['nullable', 'string'],
            'chronic_conditions' => ['nullable', 'string'],
            'emergency_contact_name' => ['nullable', 'string', 'max:120'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:40'],
            'consent_shared_record' => ['nullable', 'boolean'],
        ]);

        $seq = Patient::where('organization_id', $user->organization_id)->count() + 1;
        $recordNumber = 'PAT-' . str_pad((string) $seq, 6, '0', STR_PAD_LEFT);
        while (Patient::where('organization_id', $user->organization_id)->where('record_number', $recordNumber)->exists()) {
            $seq++;
            $recordNumber = 'PAT-' . str_pad((string) $seq, 6, '0', STR_PAD_LEFT);
        }

        $patient = Patient::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'primary_clinic_id' => $clinicId,
            'record_number' => $recordNumber,
            'consent_shared_record' => $data['consent_shared_record'] ?? true,
        ]);

        AuditLogService::log(
            $user,
            'patient.created',
            'patient',
            $patient->id,
            "Création du dossier unique {$recordNumber} ({$patient->full_name})",
            $user->organization_id,
            $clinicId,
            $request
        );

        return response()->json([
            'patient' => $patient->toApiArray(TenantContext::canAccessMedicalRecords($user)),
        ], 201);
    }

    public function record(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        // Strict tenant check: patient must belong to the user's organization
        $patient = Patient::with(['primaryClinic'])
            ->where('id', $id)
            ->where('organization_id', $user->organization_id)
            ->firstOrFail();

        $canMedical = TenantContext::canAccessMedicalRecords($user);

        // Every read of a patient record is logged for security & traceability
        AuditLogService::log(
            $user,
            $canMedical ? 'record.medical_viewed' : 'record.admin_viewed',
            'patient',
            $patient->id,
            $canMedical
                ? "Consultation du dossier médical {$patient->record_number} ({$patient->full_name})"
                : "Consultation administrative du dossier {$patient->record_number}",
            $user->organization_id,
            $clinicId,
            $request
        );

        $consultations = $canMedical
            ? $patient->consultations()->with(['clinic', 'doctor.user', 'diagnoses', 'prescriptions', 'documents'])->orderByDesc('consultation_date')->get()->map(fn ($c) => $c->toApiArray())
            : [];

        $documents = $canMedical
            ? $patient->documents()->orderByDesc('created_at')->get()->values()
            : [];

        $appointments = $patient->appointments()->with(['clinic', 'doctor.user', 'service'])->orderByDesc('scheduled_date')->get()->map(fn ($a) => $a->toApiArray());

        $auditTrail = AuditLog::with(['organization', 'clinic'])
            ->where('organization_id', $user->organization_id)
            ->where('entity_type', 'patient')
            ->where('entity_id', $patient->id)
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (AuditLog $l) => $l->toApiArray());

        return response()->json([
            'patient' => $patient->toApiArray($canMedical),
            'access_level' => $canMedical ? 'full_medical' : 'administrative_only',
            'consultations' => $consultations,
            'appointments' => $appointments,
            'documents' => $documents,
            'audit_trail' => $auditTrail,
        ]);
    }

    public function uploadDocument(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (! TenantContext::canAccessMedicalRecords($user)) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        $patient = Patient::where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();

        $data = $request->validate([
            'file' => ['required', 'file', 'max:10240'],
            'title' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'in:lab,imaging,prescription,report,other'],
            'consultation_id' => ['nullable', 'exists:consultations,id'],
        ]);

        $file = $request->file('file');
        // Stored on private local disk — never publicly exposed without auth
        $path = $file->store("medical-documents/{$user->organization_id}/{$patient->id}", 'local');

        $doc = MedicalDocument::create([
            'organization_id' => $user->organization_id,
            'patient_id' => $patient->id,
            'consultation_id' => $data['consultation_id'] ?? null,
            'uploaded_by' => $user->id,
            'title' => $data['title'] ?: $file->getClientOriginalName(),
            'category' => $data['category'] ?? 'report',
            'file_name' => $file->getClientOriginalName(),
            'storage_path' => $path,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size_kb' => (int) ceil($file->getSize() / 1024),
        ]);

        AuditLogService::log($user, 'document.uploaded', 'patient', $patient->id, "Ajout document « {$doc->title} »", $user->organization_id, $user->clinic_id, $request);

        return response()->json(['document' => $doc], 201);
    }

    public function updateAvatar(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $patient = Patient::where('id', $id)
            ->where('organization_id', $user->organization_id)
            ->firstOrFail();

        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if ($patient->avatar_path && Storage::disk('public')->exists($patient->avatar_path)) {
            Storage::disk('public')->delete($patient->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars', 'public');
        $patient->update(['avatar_path' => $path]);

        // Keep linked user account synced if the patient has an online account
        if ($patient->user) {
            $patient->user->update(['avatar_path' => $path]);
        }

        AuditLogService::log(
            $user,
            'patient.avatar_updated',
            'patient',
            $patient->id,
            "Photo de profil mise à jour pour {$patient->record_number} ({$patient->full_name})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'message' => "Photo de profil mise à jour pour {$patient->full_name}.",
            'avatar_url' => $patient->fresh()->avatar_url,
            'patient' => $patient->fresh()->toApiArray(TenantContext::canAccessMedicalRecords($user)),
        ]);
    }

    public function deleteAvatar(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $patient = Patient::where('id', $id)
            ->where('organization_id', $user->organization_id)
            ->firstOrFail();

        if ($patient->avatar_path && Storage::disk('public')->exists($patient->avatar_path)) {
            Storage::disk('public')->delete($patient->avatar_path);
        }

        $patient->update(['avatar_path' => null]);

        if ($patient->user) {
            $patient->user->update(['avatar_path' => null]);
        }

        AuditLogService::log(
            $user,
            'patient.avatar_removed',
            'patient',
            $patient->id,
            "Photo de profil supprimée pour {$patient->record_number} ({$patient->full_name})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'message' => "Photo de profil supprimée pour {$patient->full_name}.",
            'avatar_url' => null,
            'patient' => $patient->fresh()->toApiArray(TenantContext::canAccessMedicalRecords($user)),
        ]);
    }
}
