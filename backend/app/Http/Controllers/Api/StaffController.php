<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Doctor;
use App\Models\Schedule;
use App\Models\ScheduleException;
use App\Models\Service;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $users = User::where('organization_id', $user->organization_id)
            ->where('role', '!=', 'patient')
            ->orderBy('role')
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'avatar_url' => $u->avatar_url,
                'role' => $u->role,
                'roles' => [$u->role],
                'is_active' => $u->is_active,
            ]);

        return response()->json(['users' => $users]);
    }

    public function doctors(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        $doctors = Doctor::with(['user', 'services', 'clinics'])
            ->where('organization_id', $user->organization_id)
            ->get()
            ->map(fn (Doctor $d) => $d->toApiArray());

        $services = Service::where('clinic_id', $clinicId)->get();

        return response()->json([
            'doctors' => $doctors,
            'services' => $services,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $request->user();
        if (! in_array($actor->role, ['org_admin', 'clinic_admin'], true)) {
            return response()->json(['message' => 'Action réservée à l’administrateur.'], 403);
        }

        $clinicId = TenantContext::activeClinicId($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:40'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:doctor,secretary,clinic_admin'],
            'specialty' => ['nullable', 'string', 'max:120'],
            'consultation_duration' => ['nullable', 'integer', 'min:10', 'max:120'],
            'service_id' => ['nullable', 'exists:services,id'],
        ]);

        $newUser = DB::transaction(function () use ($actor, $clinicId, $data) {
            $u = User::create([
                'organization_id' => $actor->organization_id,
                'clinic_id' => $clinicId,
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'],
                'role' => $data['role'],
                'is_active' => true,
            ]);
            $u->clinics()->attach($clinicId);

            if ($data['role'] === 'doctor') {
                $doc = Doctor::create([
                    'organization_id' => $actor->organization_id,
                    'user_id' => $u->id,
                    'specialty' => $data['specialty'] ?? 'Médecine générale',
                    'consultation_duration' => $data['consultation_duration'] ?? 20,
                    'allow_self_schedule' => true,
                    'is_active' => true,
                ]);
                $doc->clinics()->attach($clinicId);
                if (! empty($data['service_id'])) {
                    $doc->services()->attach((int) $data['service_id']);
                }
                foreach (range(1, 5) as $day) {
                    Schedule::create([
                        'organization_id' => $actor->organization_id,
                        'clinic_id' => $clinicId,
                        'doctor_id' => $doc->id,
                        'day_of_week' => $day,
                        'morning_start' => '08:00',
                        'morning_end' => '12:00',
                        'afternoon_start' => $day === 3 ? null : '14:00',
                        'afternoon_end' => $day === 3 ? null : '17:00',
                        'status' => 'approved',
                    ]);
                }
            }

            return $u;
        });

        return response()->json(['user' => $newUser], 201);
    }

    public function schedules(Request $request): JsonResponse
    {
        $user = $request->user();
        $doctorId = (int) $request->query('doctor_id');

        $schedules = Schedule::where('organization_id', $user->organization_id)
            ->when($doctorId, fn ($q) => $q->where('doctor_id', $doctorId))
            ->orderBy('day_of_week')
            ->get();

        return response()->json(['schedules' => $schedules]);
    }

    public function exceptions(Request $request): JsonResponse
    {
        $user = $request->user();
        $exceptions = ScheduleException::with('doctor.user')
            ->where('organization_id', $user->organization_id)
            ->orderByDesc('date')
            ->limit(30)
            ->get()
            ->map(fn (ScheduleException $ex) => [
                'id' => $ex->id,
                'doctor_id' => $ex->doctor_id,
                'doctor_name' => $ex->doctor?->user?->name ?? '',
                'clinic_id' => $ex->clinic_id,
                'date' => $ex->date?->toDateString(),
                'type' => $ex->type,
                'reason' => $ex->reason,
                'status' => $ex->status,
            ]);

        return response()->json(['exceptions' => $exceptions]);
    }

    public function storeException(Request $request): JsonResponse
    {
        $user = $request->user();
        $clinicId = TenantContext::activeClinicId($request);

        $data = $request->validate([
            'doctor_id' => ['required', 'exists:doctors,id'],
            'date' => ['required', 'date'],
            'type' => ['required', 'in:leave,meeting,absence,block'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $ex = ScheduleException::create([
            'organization_id' => $user->organization_id,
            'clinic_id' => $clinicId,
            'doctor_id' => (int) $data['doctor_id'],
            'date' => $data['date'],
            'type' => $data['type'],
            'reason' => $data['reason'] ?? null,
            'status' => in_array($user->role, ['org_admin', 'clinic_admin'], true) ? 'approved' : 'pending',
        ]);

        return response()->json(['exception' => $ex], 201);
    }
}
