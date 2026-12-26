<?php

namespace App\Services;

use App\Models\QueueTicket;
use App\Models\Service;
use Carbon\Carbon;

class SmartQueueService
{
    public static function nextTicketNumber(int $clinicId, Service $service, string $date): string
    {
        $count = QueueTicket::where('clinic_id', $clinicId)
            ->where('service_id', $service->id)
            ->where('type', 'walk_in')
            ->whereDate('queue_date', $date)
            ->count();

        $seq = str_pad((string) ($count + 1), 3, '0', STR_PAD_LEFT);
        return "{$service->prefix}-{$seq}";
    }

    /**
     * Recalculate slot ordering and dynamic estimated wait times for active tickets of the day.
     * Rules:
     *  - Medical urgent tickets rise to the top (after any active in_consultation).
     *  - Medical priority tickets follow.
     *  - Confirmed appointments preserve their scheduled slot.
     *  - Walk-in tickets are smartly inserted into remaining availability slots (never promised exact time).
     */
    public static function recalculateQueue(int $clinicId, string $date): void
    {
        $tickets = QueueTicket::with('service')
            ->where('clinic_id', $clinicId)
            ->whereDate('queue_date', $date)
            ->whereIn('status', ['waiting', 'called', 'in_consultation'])
            ->get();

        $sorted = $tickets->sortBy(function (QueueTicket $t) {
            $statusWeight = match ($t->status) {
                'in_consultation' => 0,
                'called' => 1,
                default => 2,
            };
            $medicalWeight = match ($t->priority_medical) {
                'urgent' => 0,
                'priority' => 1,
                default => 2,
            };
            $typeWeight = $t->type === 'appointment' ? 0 : 1;
            $adminWeight = $t->priority_admin === 'normal' ? 1 : 0;

            return sprintf(
                '%d-%d-%d-%d-%s-%d',
                $statusWeight,
                $medicalWeight,
                $typeWeight,
                $adminWeight,
                $t->estimated_time ?? '09:00',
                $t->id
            );
        })->values();

        $cursor = now()->hour >= 8 && now()->hour <= 19
            ? Carbon::now()->setSeconds(0)
            : Carbon::today()->setTime(9, 0);

        $order = 1;
        $accumMinutes = 0;

        foreach ($sorted as $ticket) {
            $duration = $ticket->service?->duration_minutes ?? 15;
            if ($ticket->type === 'walk_in') {
                $ticket->estimated_time = $cursor->copy()->addMinutes($accumMinutes + $ticket->delay_minutes)->format('H:i');
                $ticket->estimated_wait_minutes = max(0, $accumMinutes + $ticket->delay_minutes);
            } else {
                $ticket->estimated_wait_minutes = max(0, $accumMinutes + $ticket->delay_minutes);
            }
            $ticket->slot_order = $order++;
            $ticket->save();

            if ($ticket->status !== 'completed') {
                $accumMinutes += $duration;
            }
        }
    }
}
