<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\QueueTicket;
use App\Models\Service;
use App\Services\NotificationService;
use App\Services\SlotAvailabilityService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicPortalController extends Controller
{
    public function showClinic(string $slug): JsonResponse
    {
        $clinic = Clinic::with('organization')->where('slug', $slug)->where('is_active', true)->first();
        if (! $clinic) {
            return response()->json(['message' => 'Clinique introuvable.'], 404);
        }

        $services = Service::where('clinic_id', $clinic->id)->where('is_active', true)->get();
        $doctors = Doctor::with(['user', 'services', 'clinics'])
            ->where('organization_id', $clinic->organization_id)
            ->where('is_active', true)
            ->whereHas('clinics', fn ($q) => $q->where('clinics.id', $clinic->id))
            ->get()
            ->map(fn (Doctor $d) => $d->toApiArray());

        $today = now()->toDateString();
        $waiting = QueueTicket::where('clinic_id', $clinic->id)
            ->whereDate('queue_date', $today)
            ->where('status', 'waiting')
            ->count();

        return response()->json([
            'clinic' => [
                'id' => $clinic->id,
                'organization_id' => $clinic->organization_id,
                'organization_name' => $clinic->organization?->name,
                'name' => $clinic->name,
                'slug' => $clinic->slug,
                'city' => $clinic->city,
                'address' => $clinic->address,
                'phone' => $clinic->phone,
                'opening_hours' => $clinic->opening_hours,
            ],
            'services' => $services,
            'doctors' => $doctors,
            'queue_summary' => [
                'waiting_count' => $waiting,
                'estimated_wait_minutes' => $waiting * 15,
            ],
        ]);
    }

    public function slots(Request $request, string $slug): JsonResponse
    {
        $clinic = Clinic::where('slug', $slug)->firstOrFail();
        $doctorId = (int) $request->query('doctor_id');
        $date = $request->query('date', now()->toDateString());
        $serviceId = $request->query('service_id');

        $duration = null;
        if ($serviceId) {
            $duration = Service::where('id', (int) $serviceId)->value('duration_minutes');
        }

        $slots = SlotAvailabilityService::getSlotsForDoctorDate($clinic->id, $doctorId, $date, $duration);
        return response()->json(['slots' => $slots]);
    }

    public function book(Request $request, string $slug): JsonResponse
    {
        $clinic = Clinic::where('slug', $slug)->where('is_active', true)->firstOrFail();

        $data = $request->validate([
            'service_id' => ['required', 'exists:services,id'],
            'doctor_id' => ['required', 'exists:doctors,id'],
            'scheduled_date' => ['required', 'date'],
            'scheduled_time' => ['required', 'string', 'max:5'],
            'first_name' => ['nullable', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        if (! SlotAvailabilityService::isSlotFree($clinic->id, (int) $data['doctor_id'], $data['scheduled_date'], $data['scheduled_time'])) {
            return response()->json(['message' => 'Ce créneau est déjà réservé. Veuillez en choisir un autre.'], 409);
        }

        $user = auth('sanctum')->user();
        $source = 'online_guest';

        if ($user && $user->role === 'patient') {
            $patient = Patient::where('user_id', $user->id)->where('organization_id', $clinic->organization_id)->first();
            $source = 'online_account';
        } else {
            $patient = null;
        }

        if (! $patient) {
            if (empty($data['first_name']) || empty($data['last_name']) || empty($data['phone'])) {
                return response()->json(['message' => 'Prénom, nom et téléphone sont requis.'], 422);
            }
            // Reuse administrative identity match only (never expose medical history)
            $patient = Patient::where('organization_id', $clinic->organization_id)
                ->where('phone', $data['phone'])
                ->first();

            if (! $patient) {
                $seq = Patient::where('organization_id', $clinic->organization_id)->count() + 1;
                $patient = Patient::create([
                    'organization_id' => $clinic->organization_id,
                    'primary_clinic_id' => $clinic->id,
                    'user_id' => $user && $user->role === 'patient' ? $user->id : null,
                    'record_number' => 'PAT-' . str_pad((string) $seq, 6, '0', STR_PAD_LEFT),
                    'first_name' => $data['first_name'],
                    'last_name' => $data['last_name'],
                    'gender' => 'M',
                    'phone' => $data['phone'],
                    'email' => $data['email'] ?? null,
                    'city' => $clinic->city,
                    'consent_shared_record' => true,
                ]);
            }
        }

        $service = Service::findOrFail((int) $data['service_id']);
        $duration = $service->duration_minutes ?: 20;
        $endTime = Carbon::createFromFormat('H:i', $data['scheduled_time'])->addMinutes($duration)->format('H:i');

        $seqRdv = Appointment::count() + 25;
        $bookingCode = 'RDV-' . str_pad((string) $seqRdv, 4, '0', STR_PAD_LEFT);
        while (Appointment::where('booking_code', $bookingCode)->exists()) {
            $seqRdv++;
            $bookingCode = 'RDV-' . str_pad((string) $seqRdv, 4, '0', STR_PAD_LEFT);
        }

        $appointment = Appointment::create([
            'organization_id' => $clinic->organization_id,
            'clinic_id' => $clinic->id,
            'patient_id' => $patient->id,
            'doctor_id' => (int) $data['doctor_id'],
            'service_id' => $service->id,
            'booking_code' => $bookingCode,
            'scheduled_date' => $data['scheduled_date'],
            'scheduled_time' => $data['scheduled_time'],
            'end_time' => $endTime,
            'duration_minutes' => $duration,
            'status' => 'confirmed',
            'source' => $source,
            'reason' => $data['reason'] ?? null,
        ]);

        NotificationService::dispatch(
            $clinic->organization_id,
            $clinic->id,
            $patient->id,
            $patient->full_name,
            $patient->phone,
            'appointment_confirmed',
            'whatsapp',
            "Confirmation {$bookingCode} : RDV le {$data['scheduled_date']} à {$data['scheduled_time']} ({$service->name}) — {$clinic->name}."
        );

        return response()->json([
            'appointment' => $appointment->toApiArray(),
        ], 201);
    }

    public function myAppointments(Request $request): JsonResponse
    {
        $user = $request->user();
        $patientIds = Patient::where('user_id', $user->id)->pluck('id');

        $appointments = Appointment::with(['patient', 'doctor.user', 'service', 'clinic'])
            ->whereIn('patient_id', $patientIds)
            ->orderByDesc('scheduled_date')
            ->get()
            ->map(fn (Appointment $a) => $a->toApiArray());

        return response()->json(['appointments' => $appointments]);
    }

    public function cancelMyAppointment(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $patientIds = Patient::where('user_id', $user->id)->pluck('id');

        $appointment = Appointment::where('id', $id)->whereIn('patient_id', $patientIds)->firstOrFail();
        $appointment->update(['status' => 'cancelled']);

        return response()->json(['appointment' => $appointment->toApiArray()]);
    }
}
