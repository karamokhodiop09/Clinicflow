<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Appointment extends Model
{
    protected $fillable = [
        'organization_id', 'clinic_id', 'patient_id', 'doctor_id', 'service_id',
        'booking_code', 'scheduled_date', 'scheduled_time', 'end_time',
        'duration_minutes', 'status', 'source', 'reason', 'notes', 'delay_minutes',
    ];

    protected $casts = [
        'scheduled_date' => 'date',
    ];

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['patient', 'doctor.user', 'service', 'clinic']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'clinic_id' => $this->clinic_id,
            'clinic_name' => $this->clinic?->name,
            'patient_id' => $this->patient_id,
            'patient_name' => $this->patient?->full_name ?? '',
            'patient_phone' => $this->patient?->phone ?? '',
            'patient_record_number' => $this->patient?->record_number ?? '',
            'doctor_id' => $this->doctor_id,
            'doctor_name' => $this->doctor?->user?->name ?? '',
            'service_id' => $this->service_id,
            'service_name' => $this->service?->name ?? '',
            'booking_code' => $this->booking_code,
            'scheduled_date' => $this->scheduled_date?->toDateString(),
            'scheduled_time' => $this->scheduled_time,
            'end_time' => $this->end_time,
            'duration_minutes' => $this->duration_minutes,
            'status' => $this->status,
            'source' => $this->source,
            'reason' => $this->reason,
            'notes' => $this->notes,
            'delay_minutes' => $this->delay_minutes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
