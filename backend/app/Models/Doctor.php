<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Doctor extends Model
{
    protected $fillable = [
        'organization_id', 'user_id', 'specialty', 'license_number',
        'bio', 'consultation_duration', 'allow_self_schedule', 'is_active',
    ];

    protected $casts = [
        'allow_self_schedule' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function clinics(): BelongsToMany
    {
        return $this->belongsToMany(Clinic::class, 'doctor_clinic');
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'doctor_service');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(Schedule::class);
    }

    public function exceptions(): HasMany
    {
        return $this->hasMany(ScheduleException::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['user', 'services', 'clinics']);
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'organization_id' => $this->organization_id,
            'name' => $this->user?->name ?? 'Médecin',
            'email' => $this->user?->email ?? '',
            'phone' => $this->user?->phone ?? '',
            'avatar_url' => $this->user?->avatar_url,
            'specialty' => $this->specialty,
            'license_number' => $this->license_number,
            'bio' => $this->bio,
            'consultation_duration' => $this->consultation_duration,
            'allow_self_schedule' => $this->allow_self_schedule,
            'is_active' => $this->is_active,
            'services' => $this->services->values(),
            'clinics' => $this->clinics->values(),
        ];
    }
}
