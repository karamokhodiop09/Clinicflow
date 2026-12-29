<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClinicDashboardController;
use App\Http\Controllers\Api\ConsultationController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicPortalController;
use App\Http\Controllers\Api\QueueController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\SuperAdminController;
use Illuminate\Support\Facades\Route;

// Public health check
Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'ClinicFlow API']));

// Auth
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/register-clinic', [AuthController::class, 'registerClinic']);
Route::post('/auth/register-patient', [AuthController::class, 'registerPatient']);

// Public Patient Portal (works without account)
Route::get('/public/clinics/{slug}', [PublicPortalController::class, 'showClinic']);
Route::get('/public/clinics/{slug}/slots', [PublicPortalController::class, 'slots']);
Route::post('/public/clinics/{slug}/book', [PublicPortalController::class, 'book']);

// Authenticated routes (Laravel Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Profile & Avatar (all users including Super Admin)
    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar']);
    Route::delete('/profile/avatar', [ProfileController::class, 'deleteAvatar']);
    Route::put('/profile', [ProfileController::class, 'updateProfile']);
    Route::post('/staff/{id}/avatar', [ProfileController::class, 'updateStaffAvatar']);
    Route::delete('/staff/{id}/avatar', [ProfileController::class, 'deleteStaffAvatar']);

    // Authenticated Patient Portal routes
    Route::get('/patient/appointments', [PublicPortalController::class, 'myAppointments']);
    Route::post('/patient/appointments/{id}/cancel', [PublicPortalController::class, 'cancelMyAppointment']);

    // Clinic Workspace
    Route::get('/clinic/dashboard', [ClinicDashboardController::class, 'index']);
    Route::get('/clinic/settings', [SettingsController::class, 'getSettings']);
    Route::put('/clinic/settings', [SettingsController::class, 'updateSettings']);

    Route::get('/organization/clinics', [SettingsController::class, 'clinics']);
    Route::post('/organization/clinics', [SettingsController::class, 'storeClinic']);

    // Appointments
    Route::get('/appointments', [AppointmentController::class, 'index']);
    Route::post('/appointments', [AppointmentController::class, 'store']);
    Route::post('/appointments/{id}/confirm', [AppointmentController::class, 'confirm']);
    Route::post('/appointments/{id}/arrive', [AppointmentController::class, 'arrive']);
    Route::post('/appointments/{id}/reschedule', [AppointmentController::class, 'reschedule']);
    Route::post('/appointments/{id}/cancel', [AppointmentController::class, 'cancel']);

    // Smart Hybrid Queue
    Route::get('/queue', [QueueController::class, 'index']);
    Route::post('/queue/tickets', [QueueController::class, 'storeTicket']);
    Route::post('/queue/call-next', [QueueController::class, 'callNext']);
    Route::post('/queue/tickets/{id}/{action}', [QueueController::class, 'action']);
    Route::post('/queue/report-delay', [QueueController::class, 'reportDelay']);

    // Patients & Medical Records (RBAC + Audit Trail)
    Route::get('/patients', [PatientController::class, 'index']);
    Route::post('/patients', [PatientController::class, 'store']);
    Route::get('/patients/{id}/record', [PatientController::class, 'record']);
    Route::post('/patients/{id}/documents', [PatientController::class, 'uploadDocument']);
    Route::post('/patients/{id}/avatar', [PatientController::class, 'updateAvatar']);
    Route::delete('/patients/{id}/avatar', [PatientController::class, 'deleteAvatar']);

    // Structured Consultations
    Route::get('/consultations', [ConsultationController::class, 'index']);
    Route::post('/consultations', [ConsultationController::class, 'store']);

    // Staff & Hybrid Schedules
    Route::get('/staff', [StaffController::class, 'index']);
    Route::post('/staff', [StaffController::class, 'store']);
    Route::get('/staff/doctors', [StaffController::class, 'doctors']);
    Route::get('/schedules', [StaffController::class, 'schedules']);
    Route::get('/schedules/exceptions', [StaffController::class, 'exceptions']);
    Route::post('/schedules/exceptions', [StaffController::class, 'storeException']);

    // Notifications (SMS, WhatsApp, Email, App)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/send', [NotificationController::class, 'send']);

    // Multi-site Reports
    Route::get('/reports/overview', [ReportController::class, 'overview']);

    // Billing & Subscriptions
    Route::get('/subscription', [SubscriptionController::class, 'index']);
    Route::post('/subscription/payments', [SubscriptionController::class, 'storePayment']);

    // Super Admin SaaS Console (NO medical record access)
    Route::prefix('super')->group(function () {
        Route::get('/dashboard', [SuperAdminController::class, 'dashboard']);
        Route::get('/organizations', [SuperAdminController::class, 'organizations']);
        Route::post('/organizations/{id}/status', [SuperAdminController::class, 'updateOrgStatus']);
        Route::get('/subscriptions', [SuperAdminController::class, 'subscriptions']);
        Route::get('/payments', [SuperAdminController::class, 'payments']);
        Route::post('/payments/{id}/verify', [SuperAdminController::class, 'verifyPayment']);
        Route::get('/plans', [SuperAdminController::class, 'plans']);
        Route::get('/audit-logs', [SuperAdminController::class, 'auditLogs']);
    });
});
