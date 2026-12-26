<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Patient;
use App\Models\QueueTicket;
use App\Models\Service;
use App\Services\NotificationService;
use App\Services\SmartQueueService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $clinicId = TenantContext::activeClinicId($request);
        $date = $request->query('date', now()->toDateString());
        $serviceId = $request->query('service_id');

        $query = QueueTicket::with(['service', 'doctor.user', 'patient'])
            ->where('clinic_id', $clinicId)
            ->whereDate('queue_date', $date);

        if ($serviceId) {
            $query->where('service_id', (int) $serviceId);
        }

        $tickets = $query->orderByRaw("CASE status WHEN 'in_consultation' THEN 0 WHEN 'called' THEN 1 WHEN 'waiting' THEN 2 ELSE 3 END")
            ->orderBy('slot_order')
            ->get();

        $waitingBefore = 0;
        $payload = $tickets->map(function (QueueTicket $t) use (&$waitingBefore) {
            $ahead = $t->status === 'waiting' ? $waitingBefore : 0;
            if ($t->status === 'waiting') {
                $waitingBefore++;
            }
            return $t->toApiArray($ahead);
        });

        return response()->json(['tickets' => $payload]);
    }

    public function storeTicket(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);
        $today = now()->toDateString();

        $data = $request->validate([
            'service_id' => ['required', 'exists:services,id'],
            'doctor_id' => ['nullable', 'exists:doctors,id'],
            'patient_id' => ['nullable', 'exists:patients,id'],
            'create_patient' => ['nullable', 'boolean'],
            'first_name' => ['nullable', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:40'],
            'priority_medical' => ['nullable', 'in:normal,priority,urgent'],
            'priority_admin' => ['nullable', 'in:normal,elderly,pregnant,vip'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (! empty($data['create_patient'])) {
            $seq = Patient::where('organization_id', $user->organization_id)->count() + 1;
            $patient = Patient::create([
                'organization_id' => $user->organization_id,
                'primary_clinic_id' => $clinicId,
                'record_number' => 'PAT-' . str_pad((string) $seq, 6, '0', STR_PAD_LEFT),
                'first_name' => $data['first_name'] ?? 'Patient',
                'last_name' => $data['last_name'] ?? 'SansRDV',
                'phone' => $data['phone'] ?? '',
                'gender' => 'M',
                'consent_shared_record' => true,
            ]);
        } else {
            $patient = Patient::where('id', $data['patient_id'])
                ->where('organization_id', $user->organization_id)
                ->firstOrFail();
        }

        $service = Service::findOrFail((int) $data['service_id']);
        $ticketNumber = SmartQueueService::nextTicketNumber($clinicId, $service, $today);

        $ticket = QueueTicket::create([
            'organization_id' => $user->organization_id,
            'clinic_id' => $clinicId,
            'service_id' => $service->id,
            'doctor_id' => $data['doctor_id'] ?? null,
            'patient_id' => $patient->id,
            'ticket_number' => $ticketNumber,
            'type' => 'walk_in',
            'queue_date' => $today,
            'estimated_time' => now()->addMinutes(15)->format('H:i'),
            'priority_medical' => $data['priority_medical'] ?? 'normal',
            'priority_admin' => $data['priority_admin'] ?? 'normal',
            'status' => 'waiting',
            'arrival_time' => now(),
            'notes' => $data['notes'] ?? null,
        ]);

        SmartQueueService::recalculateQueue($clinicId, $today);
        $ticket->refresh();

        $ahead = QueueTicket::where('clinic_id', $clinicId)
            ->whereDate('queue_date', $today)
            ->where('status', 'waiting')
            ->where('slot_order', '<', $ticket->slot_order)
            ->count();

        NotificationService::dispatch(
            $user->organization_id,
            $clinicId,
            $patient->id,
            $patient->full_name,
            $patient->phone,
            'ticket_created',
            'app',
            "Ticket {$ticketNumber} ({$service->name}). Patients devant vous : {$ahead}. Heure estimée : ~{$ticket->estimated_time}."
        );

        return response()->json(['ticket' => $ticket->toApiArray($ahead)], 201);
    }

    public function callNext(Request $request): JsonResponse
    {
        $clinicId = TenantContext::activeClinicId($request);
        $today = now()->toDateString();
        $serviceId = $request->input('service_id');

        $query = QueueTicket::where('clinic_id', $clinicId)
            ->whereDate('queue_date', $today)
            ->where('status', 'waiting');

        if ($serviceId) {
            $query->where('service_id', (int) $serviceId);
        }

        $next = $query->orderBy('slot_order')->first();
        if (! $next) {
            return response()->json(['message' => 'Aucun patient en attente dans la file.'], 404);
        }

        $next->update([
            'status' => 'called',
            'called_at' => now(),
        ]);

        SmartQueueService::recalculateQueue($clinicId, $today);

        if ($next->patient) {
            NotificationService::dispatch(
                $next->organization_id,
                $clinicId,
                $next->patient_id,
                $next->patient->full_name,
                $next->patient->phone,
                'ticket_called',
                'sms',
                "Ticket {$next->ticket_number} : c'est votre tour ! Veuillez vous présenter en salle de consultation."
            );
        }

        return response()->json(['ticket' => $next->fresh()->toApiArray()]);
    }

    public function action(Request $request, int $id, string $action): JsonResponse
    {
        $user = $request->user();
        $ticket = QueueTicket::where('id', $id)->where('organization_id', $user->organization_id)->firstOrFail();

        if ($action === 'call') {
            $ticket->update(['status' => 'called', 'called_at' => now()]);
        } elseif ($action === 'start') {
            $ticket->update(['status' => 'in_consultation', 'started_at' => now()]);
            if ($ticket->appointment) {
                $ticket->appointment->update(['status' => 'in_consultation']);
            }
        } elseif ($action === 'complete') {
            $ticket->update(['status' => 'completed', 'completed_at' => now()]);
            if ($ticket->appointment) {
                $ticket->appointment->update(['status' => 'completed']);
            }
        } else {
            return response()->json(['message' => 'Action invalide.'], 422);
        }

        SmartQueueService::recalculateQueue($ticket->clinic_id, $ticket->queue_date->toDateString());
        return response()->json(['ticket' => $ticket->fresh()->toApiArray()]);
    }

    public function reportDelay(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);
        $today = now()->toDateString();

        $data = $request->validate([
            'doctor_id' => ['required', 'exists:doctors,id'],
            'delay_minutes' => ['required', 'integer', 'min:5', 'max:180'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $tickets = QueueTicket::with('patient')
            ->where('clinic_id', $clinicId)
            ->where('doctor_id', (int) $data['doctor_id'])
            ->whereDate('queue_date', $today)
            ->whereIn('status', ['waiting', 'called'])
            ->get();

        foreach ($tickets as $t) {
            $t->update(['delay_minutes' => $t->delay_minutes + (int) $data['delay_minutes']]);
            if ($t->patient) {
                NotificationService::dispatch(
                    $user->organization_id,
                    $clinicId,
                    $t->patient_id,
                    $t->patient->full_name,
                    $t->patient->phone,
                    'doctor_delay',
                    'whatsapp',
                    "Information retard : le médecin accuse environ {$data['delay_minutes']} min de retard ({$data['reason']}). Merci de votre patience."
                );
            }
        }

        SmartQueueService::recalculateQueue($clinicId, $today);

        return response()->json([
            'affected_count' => $tickets->count(),
            'message' => 'Retard propagé et patients notifiés.',
        ]);
    }
}
