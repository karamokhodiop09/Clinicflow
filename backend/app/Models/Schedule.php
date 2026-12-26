<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Schedule extends Model
{
    protected $fillable = [
        'organization_id', 'clinic_id', 'doctor_id', 'day_of_week',
        'morning_start', 'morning_end', 'afternoon_start', 'afternoon_end',
        'is_active', 'status',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }
}
