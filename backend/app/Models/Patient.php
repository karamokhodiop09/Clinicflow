<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    protected $fillable = [
        'organization_id', 'primary_clinic_id', 'user_id', 'record_number',
        'first_name', 'last_name', 'birth_date', 'gender', 'phone', 'avatar_path', 'email',
        'address', 'city', 'blood_group', 'allergies', 'chronic_conditions',
        'emergency_contact_name', 'emergency_contact_phone', 'consent_shared_record',
    ];

    protected $casts = [
        'birth_date' => 'date',
        'consent_shared_record' => 'boolean',
    ];

    protected $appends = ['full_name', 'avatar_url'];

    public function getAvatarUrlAttribute(): ?string
    {
        if ($this->avatar_path) {
            return '/storage/' . ltrim($this->avatar_path, '/');
        }
        return $this->user?->avatar_url;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getFullNameAttribute(): string
    {
        return trim("{$this->first_name} {$this->last_name}");
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function primaryClinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class, 'primary_clinic_id');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(MedicalDocument::class);
    }

    public function toApiArray(bool $includeMedical = true): array
    {
        $this->loadMissing(['primaryClinic', 'user']);
        $base = [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'primary_clinic_id' => $this->primary_clinic_id,
            'primary_clinic_name' => $this->primaryClinic?->name,
            'record_number' => $this->record_number,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'full_name' => $this->full_name,
            'avatar_url' => $this->avatar_url,
            'birth_date' => $this->birth_date?->toDateString(),
            'gender' => $this->gender,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'emergency_contact_name' => $this->emergency_contact_name,
            'emergency_contact_phone' => $this->emergency_contact_phone,
            'consent_shared_record' => $this->consent_shared_record,
            'consultations_count' => $this->consultations_count ?? $this->consultations()->count(),
            'appointments_count' => $this->appointments_count ?? $this->appointments()->count(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
        if ($includeMedical) {
            $base['blood_group'] = $this->blood_group;
            $base['allergies'] = $this->allergies;
            $base['chronic_conditions'] = $this->chronic_conditions;
        }
        return $base;
    }
}
