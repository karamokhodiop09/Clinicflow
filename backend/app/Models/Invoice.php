<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Invoice extends Model
{
    protected $fillable = [
        'organization_id', 'payment_id', 'invoice_number',
        'amount_fcfa', 'status', 'description', 'issued_at',
    ];

    protected $casts = [
        'issued_at' => 'datetime',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing('organization');
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'organization_name' => $this->organization?->name,
            'payment_id' => $this->payment_id,
            'invoice_number' => $this->invoice_number,
            'amount_fcfa' => $this->amount_fcfa,
            'status' => $this->status,
            'description' => $this->description,
            'issued_at' => $this->issued_at?->toIso8601String(),
        ];
    }
}
