<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Consultation;
use App\Models\Doctor;
use App\Models\Patient;
use App\Services\AuditLogService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ConsultationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! TenantContext::canAccessMedicalRecords($user)) {
            return response()->json(['message' => 'Accès réservé au personnel médical autorisé.'], 403);
        }

        $clinicId = TenantContext::activeClinicId($request);
        $query = Consultation::with(['clinic', 'patient', 'doctor.user', 'diagnoses', 'prescriptions', 'documents'])
            ->where('organization_id', $user->organization_id);

        if ($user->role === 'doctor' && $user->doctorProfile) {
            $query->where('doctor_id', $user->doctorProfile->id);
        } elseif ($clinicId) {
            $query->where('clinic_id', $clinicId);
        }

        $items = $query->orderByDesc('consultation_date')->limit(50)->get()
            ->map(fn (Consultation $c) => $c->toApiArray());

        return response()->json(['consultations' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! TenantContext::canAccessMedicalRecords($user)) {
            return response()->json(['message' => 'Seuls les médecins et administrateurs autorisés peuvent rédiger une consultation.'], 403);
        }

        $clinicId = TenantContext::activeClinicId($request);
        $data = $request->validate([
            'patient_id' => ['required', 'exists:patients,id'],
            'chief_complaint' => ['required', 'string', 'max:255'],
            'symptoms' => ['required', 'string'],
            'vitals' => ['nullable', 'array'],
            'clinical_summary' => ['nullable', 'string'],
            'follow_up_date' => ['nullable', 'date'],
            'status' => ['nullable', 'in:in_progress,completed'],
            'diagnoses' => ['nullable', 'array'],
            'prescriptions' => ['nullable', 'array'],
        ]);

        $patient = Patient::where('id', $data['patient_id'])
            ->where('organization_id', $user->organization_id)
            ->firstOrFail();

        $doctorId = $user->doctorProfile?->id
            ?? Doctor::where('organization_id', $user->organization_id)->value('id');

        $consultation = DB::transaction(function () use ($user, $clinicId, $patient, $doctorId, $data) {
            $c = Consultation::create([
                'organization_id' => $user->organization_id,
                'clinic_id' => $clinicId,
                'patient_id' => $patient->id,
                'doctor_id' => $doctorId,
                'consultation_date' => now(),
                'chief_complaint' => $data['chief_complaint'],
                'symptoms' => $data['symptoms'],
                'vitals' => $data['vitals'] ?? [],
                'clinical_summary' => $data['clinical_summary'] ?? null,
                'follow_up_date' => $data['follow_up_date'] ?? null,
                'status' => $data['status'] ?? 'completed',
            ]);

            foreach ($data['diagnoses'] ?? [] as $d) {
                if (! empty($d['label'])) {
                    $c->diagnoses()->create([
                        'code' => $d['code'] ?? null,
                        'label' => $d['label'],
                        'severity' => $d['severity'] ?? 'moderate',
                        'notes' => $d['notes'] ?? null,
                    ]);
                }
            }

            foreach ($data['prescriptions'] ?? [] as $p) {
                if (! empty($p['medication'])) {
                    $c->prescriptions()->create([
                        'medication' => $p['medication'],
                        'dosage' => $p['dosage'] ?? null,
                        'frequency' => $p['frequency'] ?? null,
                        'duration' => $p['duration'] ?? null,
                        'instructions' => $p['instructions'] ?? null,
                    ]);
                }
            }

            return $c;
        });

        AuditLogService::log(
            $user,
            'consultation.created',
            'patient',
            $patient->id,
            "Consultation structurée enregistrée ({$data['chief_complaint']})",
            $user->organization_id,
            $clinicId,
            $request
        );

        return response()->json(['consultation' => $consultation->fresh()->toApiArray()], 201);
    }
}
