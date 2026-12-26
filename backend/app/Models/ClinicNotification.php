<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClinicNotification extends Model
{
    protected $table = 'notifications';

    protected $fillable = [
        'organization_id', 'clinic_id', 'patient_id', 'recipient_name',
        'recipient_contact', 'event_type', 'channel', 'subject', 'message',
        'status', 'attempts', 'scheduled_for', 'sent_at',
    ];

    protected $casts = [
        'scheduled_for' => 'datetime',
        'sent_at' => 'datetime',
    ];
}
