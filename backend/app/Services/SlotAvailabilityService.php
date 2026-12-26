<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Schedule;
use App\Models\ScheduleException;
use Carbon\Carbon;

class SlotAvailabilityService
{
    public static function getSlotsForDoctorDate(int $clinicId, int $doctorId, string $date, ?int $durationMinutes = null): array
    {
        $doctor = Doctor::find($doctorId);
        if (! $doctor) {
            return [];
        }
        $duration = $durationMinutes ?: $doctor->consultation_duration ?: 20;
        $carbonDate = Carbon::parse($date);
        $dayOfWeek = $carbonDate->dayOfWeekIso; // 1=Mon..7=Sun

        // Check full-day exception
        $hasFullDayException = ScheduleException::where('doctor_id', $doctorId)
            ->where('clinic_id', $clinicId)
            ->whereDate('date', $date)
            ->where('status', 'approved')
            ->whereNull('start_time')
            ->exists();

        if ($hasFullDayException) {
            return [];
        }

        $schedule = Schedule::where('doctor_id', $doctorId)
            ->where('clinic_id', $clinicId)
            ->where('day_of_week', $dayOfWeek)
            ->where('is_active', true)
            ->where('status', 'approved')
            ->first();

        // Fallback default hours Mon-Sat if schedule not explicitly created yet
        if (! $schedule) {
            if ($dayOfWeek === 7) {
                return [];
            }
            $ranges = [['08:00', '12:00'], ['14:00', '17:00']];
            if ($dayOfWeek === 6) {
                $ranges = [['09:00', '13:00']];
            }
        } else {
            $ranges = [];
            if ($schedule->morning_start && $schedule->morning_end) {
                $ranges[] = [$schedule->morning_start, $schedule->morning_end];
            }
            if ($schedule->afternoon_start && $schedule->afternoon_end) {
                $ranges[] = [$schedule->afternoon_start, $schedule->afternoon_end];
            }
        }

        $booked = Appointment::where('doctor_id', $doctorId)
            ->where('clinic_id', $clinicId)
            ->whereDate('scheduled_date', $date)
            ->whereNotIn('status', ['cancelled', 'rescheduled', 'no_show'])
            ->pluck('scheduled_time')
            ->all();

        $slots = [];
        foreach ($ranges as [$start, $end]) {
            $cursor = Carbon::createFromFormat('H:i', $start);
            $limit = Carbon::createFromFormat('H:i', $end);
            while ($cursor->copy()->addMinutes($duration)->lte($limit)) {
                $t = $cursor->format('H:i');
                $slots[] = [
                    'time' => $t,
                    'available' => ! in_array($t, $booked, true),
                ];
                $cursor->addMinutes($duration);
            }
        }

        return $slots;
    }

    public static function isSlotFree(int $clinicId, int $doctorId, string $date, string $time, ?int $excludeAppointmentId = null): bool
    {
        $query = Appointment::where('clinic_id', $clinicId)
            ->where('doctor_id', $doctorId)
            ->whereDate('scheduled_date', $date)
            ->where('scheduled_time', $time)
            ->whereNotIn('status', ['cancelled', 'rescheduled', 'no_show']);

        if ($excludeAppointmentId) {
            $query->where('id', '!=', $excludeAppointmentId);
        }

        return ! $query->exists();
    }
}
