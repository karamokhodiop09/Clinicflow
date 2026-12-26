<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QueueTicket extends Model
{
    protected $fillable = [
        'organization_id', 'clinic_id', 'service_id', 'doctor_id', 'patient_id',
        'appointment_id', 'ticket_number', 'type', 'queue_date', 'slot_order',
        'estimated_time', 'estimated_wait_minutes', 'priority_medical',
        'priority_admin', 'status', 'arrival_time', 'called_at', 'started_at',
        'completed_at', 'delay_minutes', 'notes',
    ];

    protected $casts = [
        'queue_date' => 'date',
        'arrival_time' => 'datetime',
        'called_at' => 'datetime',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function toApiArray(int $patientsAhead = 0): array
    {
        $this->loadMissing(['service', 'doctor.user', 'patient']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'clinic_id' => $this->clinic_id,
            'service_id' => $this->service_id,
            'service_name' => $this->service?->name ?? '',
            'doctor_id' => $this->doctor_id,
            'doctor_name' => $this->doctor?->user?->name,
            'patient_id' => $this->patient_id,
            'patient_name' => $this->patient?->full_name ?? '',
            'patient_record_number' => $this->patient?->record_number ?? '',
            'patient_phone' => $this->patient?->phone ?? '',
            'appointment_id' => $this->appointment_id,
            'ticket_number' => $this->ticket_number,
            'type' => $this->type,
            'queue_date' => $this->queue_date?->toDateString(),
            'slot_order' => $this->slot_order,
            'estimated_time' => $this->estimated_time,
            'estimated_wait_minutes' => $this->estimated_wait_minutes,
            'patients_ahead' => $patientsAhead,
            'priority_medical' => $this->priority_medical,
            'priority_admin' => $this->priority_admin,
            'status' => $this->status,
            'arrival_time' => $this->arrival_time?->toIso8601String(),
            'called_at' => $this->called_at?->toIso8601String(),
            'started_at' => $this->started_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'delay_minutes' => $this->delay_minutes,
            'notes' => $this->notes,
        ];
    }
}
