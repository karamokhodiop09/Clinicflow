<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\QueueTicket;
use App\Models\Service;
use App\Services\AuditLogService;
use App\Services\NotificationService;
use App\Services\SlotAvailabilityService;
use App\Services\SmartQueueService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppointmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $clinicId = TenantContext::activeClinicId($request);
        $view = $request->query('view', 'day');
        $date = $request->query('date', now()->toDateString());
        $search = $request->query('search');

        $query = Appointment::with(['patient', 'doctor.user', 'service', 'clinic'])
            ->where('clinic_id', $clinicId);

        $carbon = Carbon::parse($date);
        if ($view === 'day') {
            $query->whereDate('scheduled_date', $carbon->toDateString());
        } elseif ($view === 'week') {
            $query->whereBetween('scheduled_date', [
                $carbon->copy()->startOfWeek()->toDateString(),
                $carbon->copy()->endOfWeek()->toDateString(),
            ]);
        } elseif ($view === 'month') {
            $query->whereBetween('scheduled_date', [
                $carbon->copy()->startOfMonth()->toDateString(),
                $carbon->copy()->endOfMonth()->toDateString(),
            ]);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_code', 'like', "%{$search}%")
                    ->orWhereHas('patient', function ($pq) use ($search) {
                        $pq->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%")
                            ->orWhere('record_number', 'like', "%{$search}%");
                    });
            });
        }

        $appointments = $query->orderBy('scheduled_date')->orderBy('scheduled_time')->get()
            ->map(fn (Appointment $a) => $a->toApiArray());

        return response()->json(['appointments' => $appointments]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        $data = $request->validate([
            'patient_id' => ['required', 'exists:patients,id'],
            'doctor_id' => ['required', 'exists:doctors,id'],
            'service_id' => ['required', 'exists:services,id'],
            'scheduled_date' => ['required', 'date'],
            'scheduled_time' => ['required', 'string', 'max:5'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        // Strict tenant check
        $patient = Patient::where('id', $data['patient_id'])
            ->where('organization_id', $user->organization_id)
            ->firstOrFail();

        if (! SlotAvailabilityService::isSlotFree($clinicId, (int) $data['doctor_id'], $data['scheduled_date'], $data['scheduled_time'])) {
            return response()->json(['message' => 'Conflit : ce créneau est déjà réservé pour ce médecin.'], 409);
        }

        $service = Service::findOrFail((int) $data['service_id']);
        $duration = $service->duration_minutes ?: 20;
        $endTime = Carbon::createFromFormat('H:i', $data['scheduled_time'])->addMinutes($duration)->format('H:i');

        $seq = Appointment::count() + 25;
        $code = 'RDV-' . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
        while (Appointment::where('booking_code', $code)->exists()) {
            $seq++;
            $code = 'RDV-' . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
        }

        $appointment = Appointment::create([
            'organization_id' => $user->organization_id,
            'clinic_id' => $clinicId,
            'patient_id' => $patient->id,
            'doctor_id' => (int) $data['doctor_id'],
            'service_id' => $service->id,
            'booking_code' => $code,
            'scheduled_date' => $data['scheduled_date'],
            'scheduled_time' => $data['scheduled_time'],
            'end_time' => $endTime,
            'duration_minutes' => $duration,
            'status' => 'confirmed',
            'source' => $user->role === 'doctor' ? 'doctor' : 'secretary',
            'reason' => $data['reason'] ?? null,
        ]);

        NotificationService::dispatch(
            $user->organization_id,
            $clinicId,
            $patient->id,
            $patient->full_name,
            $patient->phone,
            'appointment_confirmed',
            'sms',
            "Votre RDV {$code} est confirmé le {$data['scheduled_date']} à {$data['scheduled_time']}."
        );

        AuditLogService::log($user, 'appointment.created', 'appointment', $appointment->id, "Création RDV {$code}", $user->organization_id, $clinicId, $request);

        return response()->json(['appointment' => $appointment->toApiArray()], 201);
    }

    public function confirm(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $appointment = Appointment::where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();
        $appointment->update(['status' => 'confirmed']);
        return response()->json(['appointment' => $appointment->toApiArray()]);
    }

    public function arrive(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $appointment = Appointment::where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();
        $appointment->update(['status' => 'arrived']);

        $today = now()->toDateString();
        $exists = QueueTicket::where('appointment_id', $appointment->id)->exists();
        if (! $exists) {
            QueueTicket::create([
                'organization_id' => $appointment->organization_id,
                'clinic_id' => $appointment->clinic_id,
                'service_id' => $appointment->service_id,
                'doctor_id' => $appointment->doctor_id,
                'patient_id' => $appointment->patient_id,
                'appointment_id' => $appointment->id,
                'ticket_number' => $appointment->booking_code,
                'type' => 'appointment',
                'queue_date' => $today,
                'estimated_time' => $appointment->scheduled_time,
                'priority_medical' => 'normal',
                'priority_admin' => 'normal',
                'status' => 'waiting',
                'arrival_time' => now(),
            ]);
            SmartQueueService::recalculateQueue($appointment->clinic_id, $today);
        }

        return response()->json(['appointment' => $appointment->toApiArray()]);
    }

    public function reschedule(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'scheduled_date' => ['required', 'date'],
            'scheduled_time' => ['required', 'string', 'max:5'],
        ]);

        $appointment = Appointment::with('patient')->where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();

        if (! SlotAvailabilityService::isSlotFree($appointment->clinic_id, $appointment->doctor_id, $data['scheduled_date'], $data['scheduled_time'], $appointment->id)) {
            return response()->json(['message' => 'Ce nouveau créneau est déjà occupé.'], 409);
        }

        $endTime = Carbon::createFromFormat('H:i', $data['scheduled_time'])->addMinutes($appointment->duration_minutes)->format('H:i');
        $appointment->update([
            'scheduled_date' => $data['scheduled_date'],
            'scheduled_time' => $data['scheduled_time'],
            'end_time' => $endTime,
            'status' => 'confirmed',
        ]);

        NotificationService::dispatch(
            $user->organization_id,
            $appointment->clinic_id,
            $appointment->patient_id,
            $appointment->patient->full_name,
            $appointment->patient->phone,
            'appointment_reminder',
            'whatsapp',
            "Votre RDV {$appointment->booking_code} a été reporté au {$data['scheduled_date']} à {$data['scheduled_time']}."
        );

        return response()->json(['appointment' => $appointment->toApiArray()]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $appointment = Appointment::with('patient')->where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();
        $appointment->update(['status' => 'cancelled']);

        NotificationService::dispatch(
            $user->organization_id,
            $appointment->clinic_id,
            $appointment->patient_id,
            $appointment->patient->full_name,
            $appointment->patient->phone,
            'appointment_cancelled',
            'sms',
            "Votre rendez-vous {$appointment->booking_code} a été annulé. Contactez la clinique pour reprogrammer."
        );

        return response()->json(['appointment' => $appointment->toApiArray()]);
    }
}
