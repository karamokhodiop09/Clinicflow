<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionPlan extends Model
{
    protected $fillable = [
        'name', 'slug', 'price_fcfa', 'billing_cycle', 'max_clinics',
        'max_doctors', 'max_staff', 'storage_gb', 'included_sms',
        'features', 'is_popular', 'is_active',
    ];

    protected $casts = [
        'features' => 'array',
        'is_popular' => 'boolean',
        'is_active' => 'boolean',
    ];
}
