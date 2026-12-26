<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Organizations (client medical groups — top tenant level)
        Schema::create('organizations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('email')->unique();
            $table->string('phone', 40);
            $table->string('address')->nullable();
            $table->string('city', 100)->default('Dakar');
            $table->string('country', 100)->default('Sénégal');
            $table->string('status', 30)->default('trial')->index(); // trial, active, grace, suspended, expired
            $table->timestamps();
        });

        // 2. Clinics / Establishments (sites belonging to an organization: Mbour, Thiès, Dakar)
        Schema::create('clinics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('code', 20)->index();
            $table->string('city', 100);
            $table->string('address');
            $table->string('phone', 40);
            $table->string('email')->nullable();
            $table->string('opening_hours')->default('08h00 - 18h00');
            $table->unsignedSmallInteger('default_slot_minutes')->default(20);
            $table->boolean('is_main')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['organization_id', 'is_active']);
        });

        // 3. Clinic settings
        Schema::create('clinic_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('reminder_hours_before_1')->default(24);
            $table->unsignedSmallInteger('reminder_hours_before_2')->default(2);
            $table->unsignedSmallInteger('cancellation_notice_hours')->default(4);
            $table->unsignedSmallInteger('delay_alert_threshold_minutes')->default(15);
            $table->boolean('auto_sms_reminders')->default(true);
            $table->boolean('auto_whatsapp_reminders')->default(true);
            $table->boolean('auto_email_reminders')->default(true);
            $table->boolean('allow_walkin_online_display')->default(true);
            $table->timestamps();
        });

        // 4. Extend users table for multi-tenancy
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('organization_id')->nullable()->after('id')->constrained()->nullOnDelete();
            $table->foreignId('clinic_id')->nullable()->after('organization_id')->constrained()->nullOnDelete();
            $table->string('phone', 40)->nullable()->after('email');
            $table->string('role', 40)->default('secretary')->after('password')->index(); // super_admin, org_admin, clinic_admin, secretary, doctor, patient
            $table->boolean('is_active')->default(true)->after('role');
        });

        // 5. Pivot: user <-> clinics (multi-site staff assignment)
        Schema::create('clinic_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['clinic_id', 'user_id']);
        });

        // 6. Medical services / specialties
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 20);
            $table->string('prefix', 5)->default('A'); // Ticket prefix: A-014, P-003...
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->default(20);
            $table->unsignedInteger('price_fcfa')->default(10000);
            $table->string('color', 20)->default('#14B8A6');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['clinic_id', 'is_active']);
        });

        // 7. Doctors
        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('specialty');
            $table->string('license_number', 60)->nullable();
            $table->text('bio')->nullable();
            $table->unsignedSmallInteger('consultation_duration')->default(20);
            $table->boolean('allow_self_schedule')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('doctor_clinic', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['doctor_id', 'clinic_id']);
        });

        Schema::create('doctor_service', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['doctor_id', 'service_id']);
        });

        // 8. Hybrid Schedules
        Schema::create('schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 1=Mon .. 7=Sun
            $table->string('morning_start', 5)->nullable();
            $table->string('morning_end', 5)->nullable();
            $table->string('afternoon_start', 5)->nullable();
            $table->string('afternoon_end', 5)->nullable();
            $table->boolean('is_active')->default(true);
            $table->string('status', 20)->default('approved'); // approved, pending, rejected
            $table->timestamps();
            $table->unique(['doctor_id', 'clinic_id', 'day_of_week']);
        });

        Schema::create('schedule_exceptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('start_time', 5)->nullable();
            $table->string('end_time', 5)->nullable();
            $table->string('type', 20)->default('absence'); // leave, meeting, absence, block
            $table->string('reason')->nullable();
            $table->string('status', 20)->default('approved');
            $table->timestamps();
            $table->index(['doctor_id', 'date']);
        });

        // 9. Patients (centralized at Organization level, access controlled & audited)
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('primary_clinic_id')->constrained('clinics')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('record_number', 30)->index(); // PAT-000125
            $table->string('first_name');
            $table->string('last_name');
            $table->date('birth_date')->nullable();
            $table->string('gender', 5)->default('M');
            $table->string('phone', 40)->index();
            $table->string('email')->nullable();
            $table->string('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('blood_group', 10)->nullable();
            $table->text('allergies')->nullable();
            $table->text('chronic_conditions')->nullable();
            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone', 40)->nullable();
            $table->boolean('consent_shared_record')->default(true);
            $table->timestamps();
            $table->unique(['organization_id', 'record_number']);
            $table->index(['organization_id', 'last_name', 'first_name']);
        });

        // 10. Appointments
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->string('booking_code', 25)->unique(); // RDV-0025
            $table->date('scheduled_date');
            $table->string('scheduled_time', 5); // HH:MM
            $table->string('end_time', 5);
            $table->unsignedSmallInteger('duration_minutes')->default(20);
            $table->string('status', 25)->default('confirmed')->index();
            $table->string('source', 25)->default('secretary'); // online_guest, online_account, secretary, doctor
            $table->string('reason')->nullable();
            $table->text('notes')->nullable();
            $table->unsignedSmallInteger('delay_minutes')->default(0);
            $table->timestamps();
            // Prevent double booking same doctor, date, time (checked actively for non-cancelled in service)
            $table->index(['clinic_id', 'scheduled_date', 'doctor_id']);
            $table->index(['organization_id', 'scheduled_date']);
        });

        // 11. Hybrid Queue Tickets (Appointments + Walk-ins)
        Schema::create('queue_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('ticket_number', 25); // A-014 or RDV-0025
            $table->string('type', 20)->default('walk_in'); // appointment, walk_in
            $table->date('queue_date');
            $table->unsignedInteger('slot_order')->default(100);
            $table->string('estimated_time', 5)->default('08:00');
            $table->unsignedSmallInteger('estimated_wait_minutes')->default(0);
            $table->string('priority_medical', 20)->default('normal'); // normal, priority, urgent
            $table->string('priority_admin', 20)->default('normal'); // normal, elderly, pregnant, vip
            $table->string('status', 25)->default('waiting')->index(); // waiting, called, in_consultation, completed, cancelled, no_show
            $table->timestamp('arrival_time')->useCurrent();
            $table->timestamp('called_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedSmallInteger('delay_minutes')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['clinic_id', 'queue_date', 'status']);
        });

        // 12. Structured Consultations
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('queue_ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('consultation_date')->useCurrent();
            $table->string('chief_complaint'); // Motif
            $table->text('symptoms'); // Symptômes & observations
            $table->json('vitals')->nullable(); // Constantes (temp, tension, pouls, poids, SpO2)
            $table->text('clinical_summary')->nullable(); // Compte rendu
            $table->date('follow_up_date')->nullable();
            $table->string('status', 25)->default('completed'); // in_progress, completed
            $table->timestamps();
            $table->index(['organization_id', 'patient_id']);
        });

        Schema::create('diagnoses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->string('code', 20)->nullable();
            $table->string('label');
            $table->string('severity', 20)->default('moderate'); // mild, moderate, severe
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->string('medication');
            $table->string('dosage', 80)->nullable();
            $table->string('frequency', 120)->nullable();
            $table->string('duration', 80)->nullable();
            $table->text('instructions')->nullable();
            $table->timestamps();
        });

        Schema::create('medical_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('consultation_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->string('category', 30)->default('report'); // lab, imaging, prescription, report, other
            $table->string('file_name');
            $table->string('storage_path');
            $table->string('mime_type', 100)->default('application/pdf');
            $table->unsignedInteger('size_kb')->default(0);
            $table->timestamps();
        });

        // 13. Notifications (SMS, WhatsApp, Email, App)
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('clinic_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('patient_id')->nullable()->constrained()->nullOnDelete();
            $table->string('recipient_name');
            $table->string('recipient_contact');
            $table->string('event_type', 40);
            $table->string('channel', 20); // sms, whatsapp, email, app
            $table->string('subject')->nullable();
            $table->text('message');
            $table->string('status', 20)->default('pending'); // pending, sent, delivered, failed
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->timestamp('scheduled_for')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
            $table->index(['organization_id', 'channel', 'status']);
        });

        // 14. SaaS Billing: Plans, Addons, Subscriptions, Payments, Invoices
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->unsignedInteger('price_fcfa');
            $table->string('billing_cycle', 20)->default('monthly');
            $table->unsignedSmallInteger('max_clinics')->default(1);
            $table->unsignedSmallInteger('max_doctors')->default(3);
            $table->unsignedSmallInteger('max_staff')->default(10);
            $table->unsignedSmallInteger('storage_gb')->default(5);
            $table->unsignedInteger('included_sms')->default(100);
            $table->json('features');
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('subscription_addons', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->unsignedInteger('price_fcfa');
            $table->string('unit', 40);
            $table->text('description');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained('subscription_plans');
            $table->unsignedInteger('amount_fcfa');
            $table->unsignedInteger('addons_amount_fcfa')->default(0);
            $table->unsignedInteger('total_fcfa');
            $table->string('status', 25)->default('trial'); // trial, active, grace, suspended, expired
            $table->date('starts_at');
            $table->date('expires_at');
            $table->date('grace_ends_at')->nullable();
            $table->boolean('auto_renew')->default(true);
            $table->json('active_addons')->nullable();
            $table->timestamps();
            $table->index(['organization_id', 'status']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_id')->constrained()->cascadeOnDelete();
            $table->foreignId('target_plan_id')->nullable()->constrained('subscription_plans')->nullOnDelete();
            $table->string('reference', 40)->unique();
            $table->string('method', 30); // wave, orange_money, card, bank_transfer, manual
            $table->unsignedInteger('amount_fcfa');
            $table->string('status', 30)->default('pending_verification'); // pending, pending_verification, confirmed, rejected, refunded
            $table->string('provider_transaction_id')->nullable();
            $table->text('proof_note')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'method']);
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->string('invoice_number', 40)->unique();
            $table->unsignedInteger('amount_fcfa');
            $table->string('status', 20)->default('paid'); // issued, paid, cancelled
            $table->string('description');
            $table->timestamp('issued_at')->useCurrent();
            $table->timestamps();
        });

        // 15. Security Audit Logs
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('clinic_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('user_name');
            $table->string('user_role', 40);
            $table->string('action', 60)->index();
            $table->string('entity_type', 60);
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->text('description');
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
            $table->index(['organization_id', 'entity_type', 'entity_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('subscription_addons');
        Schema::dropIfExists('subscription_plans');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('medical_documents');
        Schema::dropIfExists('prescriptions');
        Schema::dropIfExists('diagnoses');
        Schema::dropIfExists('consultations');
        Schema::dropIfExists('queue_tickets');
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('patients');
        Schema::dropIfExists('schedule_exceptions');
        Schema::dropIfExists('schedules');
        Schema::dropIfExists('doctor_service');
        Schema::dropIfExists('doctor_clinic');
        Schema::dropIfExists('doctors');
        Schema::dropIfExists('services');
        Schema::dropIfExists('clinic_user');
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('clinic_id');
            $table->dropConstrainedForeignId('organization_id');
            $table->dropColumn(['phone', 'role', 'is_active']);
        });
        Schema::dropIfExists('clinic_settings');
        Schema::dropIfExists('clinics');
        Schema::dropIfExists('organizations');
    }
};
