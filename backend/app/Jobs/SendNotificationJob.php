<?php

namespace App\Jobs;

use App\Models\ClinicNotification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendNotificationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public int $notificationId)
    {
    }

    public function handle(): void
    {
        $notification = ClinicNotification::find($this->notificationId);
        if (! $notification) {
            return;
        }

        // Plug real SMS (Orange SMS API / Twilio), WhatsApp Cloud API, or SMTP providers here.
        $notification->update([
            'attempts' => $notification->attempts + 1,
            'status' => in_array($notification->channel, ['sms', 'whatsapp', 'app'], true) ? 'delivered' : 'sent',
            'sent_at' => now(),
        ]);
    }
}
