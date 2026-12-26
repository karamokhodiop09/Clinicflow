<?php

namespace App\Services;

use App\Jobs\SendNotificationJob;
use App\Models\ClinicNotification;

class NotificationService
{
    public static function dispatch(
        int $organizationId,
        ?int $clinicId,
        ?int $patientId,
        string $recipientName,
        string $recipientContact,
        string $eventType,
        string $channel,
        string $message,
        ?string $subject = null
    ): ClinicNotification {
        $notif = ClinicNotification::create([
            'organization_id' => $organizationId,
            'clinic_id' => $clinicId,
            'patient_id' => $patientId,
            'recipient_name' => $recipientName,
            'recipient_contact' => $recipientContact,
            'event_type' => $eventType,
            'channel' => $channel,
            'subject' => $subject,
            'message' => $message,
            'status' => 'pending',
            'attempts' => 0,
        ]);

        // Process synchronously in local dev or push to Redis/database queue in production
        if (config('queue.default') === 'sync') {
            SendNotificationJob::dispatchSync($notif->id);
        } else {
            SendNotificationJob::dispatch($notif->id);
        }

        return $notif->fresh();
    }
}
