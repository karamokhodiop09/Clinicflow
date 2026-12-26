<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Consultation extends Model
{
    protected $fillable = [
        'organization_id', 'clinic_id', 'patient_id', 'doctor_id',
        'appointment_id', 'queue_ticket_id', 'consultation_date',
        'chief_complaint', 'symptoms', 'vitals', 'clinical_summary',
        'follow_up_date', 'status',
    ];

    protected $casts = [
        'consultation_date' => 'datetime',
        'follow_up_date' => 'date',
        'vitals' => 'array',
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

    public function diagnoses(): HasMany
    {
        return $this->hasMany(Diagnosis::class);
    }

    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(MedicalDocument::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['clinic', 'patient', 'doctor.user', 'diagnoses', 'prescriptions', 'documents']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'clinic_id' => $this->clinic_id,
            'clinic_name' => $this->clinic?->name,
            'patient_id' => $this->patient_id,
            'patient_name' => $this->patient?->full_name ?? '',
            'patient_record_number' => $this->patient?->record_number ?? '',
            'doctor_id' => $this->doctor_id,
            'doctor_name' => $this->doctor?->user?->name ?? '',
            'doctor_specialty' => $this->doctor?->specialty ?? '',
            'appointment_id' => $this->appointment_id,
            'queue_ticket_id' => $this->queue_ticket_id,
            'consultation_date' => $this->consultation_date?->toIso8601String(),
            'chief_complaint' => $this->chief_complaint,
            'symptoms' => $this->symptoms,
            'vitals' => $this->vitals ?? [],
            'clinical_summary' => $this->clinical_summary ?? '',
            'follow_up_date' => $this->follow_up_date?->toDateString(),
            'status' => $this->status,
            'diagnoses' => $this->diagnoses->values(),
            'prescriptions' => $this->prescriptions->values(),
            'documents' => $this->documents->values(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
