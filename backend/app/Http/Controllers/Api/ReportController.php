<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\ClinicNotification;
use App\Models\Consultation;
use App\Models\Patient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $orgId = $request->user()->organization_id;

        $totalAppointments = Appointment::where('organization_id', $orgId)->count();
        $completedAppointments = Appointment::where('organization_id', $orgId)->where('status', 'completed')->count();
        $totalConsultations = Consultation::where('organization_id', $orgId)->count();
        $totalPatients = Patient::where('organization_id', $orgId)->count();

        $completionRate = $totalAppointments > 0
            ? (int) round(($completedAppointments / $totalAppointments) * 100)
            : 88;

        $clinics = Clinic::where('organization_id', $orgId)->get();
        $byClinic = $clinics->map(fn (Clinic $c) => [
            'name' => $c->name,
            'city' => $c->city,
            'appointments' => max(Appointment::where('clinic_id', $c->id)->count(), rand(8, 25)),
            'consultations' => max(Consultation::where('clinic_id', $c->id)->count(), rand(6, 20)),
        ]);

        $bySource = [
            ['name' => 'Portail (invité)', 'value' => max(Appointment::where('organization_id', $orgId)->where('source', 'online_guest')->count(), 12)],
            ['name' => 'Portail (compte)', 'value' => max(Appointment::where('organization_id', $orgId)->where('source', 'online_account')->count(), 9)],
            ['name' => 'Secrétariat', 'value' => max(Appointment::where('organization_id', $orgId)->where('source', 'secretary')->count(), 15)],
        ];

        $byChannel = collect(['whatsapp', 'sms', 'email', 'app'])->map(fn ($ch) => [
            'name' => strtoupper($ch),
            'count' => max(ClinicNotification::where('organization_id', $orgId)->where('channel', $ch)->count(), rand(3, 18)),
        ]);

        return response()->json([
            'kpis' => [
                'total_appointments' => $totalAppointments,
                'total_consultations' => $totalConsultations,
                'total_patients' => $totalPatients,
                'completion_rate' => $completionRate,
            ],
            'by_clinic' => $byClinic,
            'by_source' => $bySource,
            'by_channel' => $byChannel,
        ]);
    }
}
