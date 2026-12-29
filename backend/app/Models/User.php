<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, HasRoles, Notifiable;

    protected $fillable = [
        'organization_id', 'clinic_id', 'name', 'email', 'phone',
        'avatar_path', 'password', 'role', 'is_active',
    ];

    protected $appends = ['avatar_url'];

    public function getAvatarUrlAttribute(): ?string
    {
        return $this->avatar_path ? '/storage/' . ltrim($this->avatar_path, '/') : null;
    }

    protected $hidden = [
        'password', 'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function clinics(): BelongsToMany
    {
        return $this->belongsToMany(Clinic::class, 'clinic_user');
    }

    public function doctorProfile(): HasOne
    {
        return $this->hasOne(Doctor::class);
    }

    public function patientProfile(): HasOne
    {
        return $this->hasOne(Patient::class);
    }

    public function toSessionArray(): array
    {
        $this->loadMissing(['organization.activeSubscription.plan', 'clinic', 'clinics']);

        $orgClinics = $this->organization
            ? ($this->role === 'org_admin'
                ? $this->organization->clinics()->get()
                : ($this->clinics->count() ? $this->clinics : ($this->clinic ? collect([$this->clinic]) : collect())))
            : collect();

        $activeSub = $this->organization?->activeSubscription;

        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'clinic_id' => $this->clinic_id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'avatar_url' => $this->avatar_url,
            'role' => $this->role,
            'roles' => [$this->role],
            'is_active' => $this->is_active,
            'organization' => $this->organization ? [
                'id' => $this->organization->id,
                'name' => $this->organization->name,
                'slug' => $this->organization->slug,
                'status' => $this->organization->status,
                'active_subscription' => $activeSub ? [
                    'id' => $activeSub->id,
                    'plan_id' => $activeSub->plan_id,
                    'plan_name' => $activeSub->plan?->name ?? 'Standard',
                    'status' => $activeSub->status,
                    'total_fcfa' => $activeSub->total_fcfa,
                    'expires_at' => $activeSub->expires_at?->toDateString(),
                ] : null,
            ] : null,
            'clinic' => $this->clinic,
            'clinics' => $orgClinics->values(),
        ];
    }
}
