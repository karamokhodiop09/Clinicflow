<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    protected $fillable = [
        'organization_id', 'subscription_id', 'target_plan_id', 'reference',
        'method', 'amount_fcfa', 'status', 'provider_transaction_id',
        'proof_note', 'verified_by', 'paid_at',
    ];

    protected $casts = [
        'paid_at' => 'datetime',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function toApiArray(): array
    {
        $this->loadMissing(['organization', 'verifier']);
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'organization_name' => $this->organization?->name,
            'subscription_id' => $this->subscription_id,
            'reference' => $this->reference,
            'method' => $this->method,
            'amount_fcfa' => $this->amount_fcfa,
            'status' => $this->status,
            'provider_transaction_id' => $this->provider_transaction_id,
            'proof_note' => $this->proof_note,
            'verified_by_name' => $this->verifier?->name,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
