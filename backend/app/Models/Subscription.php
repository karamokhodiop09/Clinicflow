<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subscription extends Model
{
    protected $fillable = [
        'organization_id', 'plan_id', 'amount_fcfa', 'addons_amount_fcfa',
        'total_fcfa', 'status', 'starts_at', 'expires_at', 'grace_ends_at',
        'auto_renew', 'active_addons',
    ];

    protected $casts = [
        'starts_at' => 'date',
        'expires_at' => 'date',
        'grace_ends_at' => 'date',
        'auto_renew' => 'boolean',
        'active_addons' => 'array',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(SubscriptionPlan::class, 'plan_id');
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['organization', 'plan']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'organization_name' => $this->organization?->name,
            'plan_id' => $this->plan_id,
            'plan_name' => $this->plan?->name ?? '',
            'plan_slug' => $this->plan?->slug ?? '',
            'amount_fcfa' => $this->amount_fcfa,
            'addons_amount_fcfa' => $this->addons_amount_fcfa,
            'total_fcfa' => $this->total_fcfa,
            'status' => $this->status,
            'starts_at' => $this->starts_at?->toDateString(),
            'expires_at' => $this->expires_at?->toDateString(),
            'grace_ends_at' => $this->grace_ends_at?->toDateString(),
            'auto_renew' => $this->auto_renew,
            'active_addons' => $this->active_addons ?? [],
        ];
    }
}
