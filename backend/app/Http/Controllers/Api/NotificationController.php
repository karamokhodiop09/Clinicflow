<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ClinicNotification;
use App\Services\NotificationService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $channel = $request->query('channel');

        $query = ClinicNotification::where('organization_id', $user->organization_id);
        if ($channel) {
            $query->where('channel', $channel);
        }

        return response()->json([
            'notifications' => $query->orderByDesc('created_at')->limit(60)->get(),
        ]);
    }

    public function send(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        $data = $request->validate([
            'recipient_name' => ['required', 'string', 'max:150'],
            'recipient_contact' => ['required', 'string', 'max:150'],
            'channel' => ['required', 'in:sms,whatsapp,email,app'],
            'event_type' => ['required', 'string', 'max:40'],
            'message' => ['required', 'string'],
        ]);

        $notif = NotificationService::dispatch(
            $user->organization_id,
            $clinicId,
            null,
            $data['recipient_name'],
            $data['recipient_contact'],
            $data['event_type'],
            $data['channel'],
            $data['message']
        );

        return response()->json(['notification' => $notif], 201);
    }
}
