<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClinicSetting extends Model
{
    protected $fillable = [
        'clinic_id', 'reminder_hours_before_1', 'reminder_hours_before_2',
        'cancellation_notice_hours', 'delay_alert_threshold_minutes',
        'auto_sms_reminders', 'auto_whatsapp_reminders', 'auto_email_reminders',
        'allow_walkin_online_display',
    ];

    protected $casts = [
        'auto_sms_reminders' => 'boolean',
        'auto_whatsapp_reminders' => 'boolean',
        'auto_email_reminders' => 'boolean',
        'allow_walkin_online_display' => 'boolean',
    ];

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }
}
