<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Clinic;
use App\Models\ClinicNotification;
use App\Models\ClinicSetting;
use App\Models\Consultation;
use App\Models\Doctor;
use App\Models\Invoice;
use App\Models\Organization;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\QueueTicket;
use App\Models\Schedule;
use App\Models\Service;
use App\Models\Subscription;
use App\Models\SubscriptionAddon;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Subscription Plans (FCFA)
        $starter = SubscriptionPlan::create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_fcfa' => 15000,
            'max_clinics' => 1,
            'max_doctors' => 3,
            'max_staff' => 6,
            'storage_gb' => 5,
            'included_sms' => 100,
            'is_popular' => false,
            'features' => [
                '1 établissement inclus',
                'Jusqu’à 3 médecins',
                'Rendez-vous & file d’attente',
                'Dossiers patients numériques',
                '100 SMS inclus / mois',
            ],
        ]);

        $standard = SubscriptionPlan::create([
            'name' => 'Standard',
            'slug' => 'standard',
            'price_fcfa' => 25000,
            'max_clinics' => 3,
            'max_doctors' => 10,
            'max_staff' => 20,
            'storage_gb' => 20,
            'included_sms' => 500,
            'is_popular' => true,
            'features' => [
                'Jusqu’à 3 établissements',
                'Jusqu’à 10 médecins',
                'Consultations structurées & documents',
                'Rappels SMS, WhatsApp & Email',
                '500 SMS inclus / mois',
                'Rapports multi-sites',
            ],
        ]);

        $premium = SubscriptionPlan::create([
            'name' => 'Premium',
            'slug' => 'premium',
            'price_fcfa' => 40000,
            'max_clinics' => 10,
            'max_doctors' => 999,
            'max_staff' => 999,
            'storage_gb' => 100,
            'included_sms' => 1500,
            'is_popular' => false,
            'features' => [
                'Jusqu’à 10 établissements',
                'Médecins & personnel illimités',
                'Dossier centralisé inter-sites',
                '1 500 SMS inclus / mois',
                'Support prioritaire & audit avancé',
            ],
        ]);

        // Add-ons
        SubscriptionAddon::insert([
            ['name' => 'Pack 500 SMS', 'slug' => 'sms-500', 'price_fcfa' => 7500, 'unit' => 'pack', 'description' => 'Rappels et confirmations SMS au Sénégal', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'WhatsApp Business', 'slug' => 'whatsapp-pro', 'price_fcfa' => 10000, 'unit' => 'mois', 'description' => 'Messages automatiques WhatsApp avec confirmation de lecture', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Stockage +50 Go', 'slug' => 'storage-50', 'price_fcfa' => 5000, 'unit' => 'mois', 'description' => 'Archivage chiffré de comptes rendus et imagerie', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Rapports avancés', 'slug' => 'analytics-pro', 'price_fcfa' => 8000, 'unit' => 'mois', 'description' => 'Exports mensuels et comparatifs multi-cliniques', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 2. Super Admin (Platform Owner — NO automatic access to medical records)
        $superAdmin = User::create([
            'name' => 'Super Admin ClinicFlow',
            'email' => 'superadmin@clinicflow.sn',
            'phone' => '+221 77 000 00 01',
            'password' => 'password',
            'role' => 'super_admin',
            'is_active' => true,
        ]);

        // 3. Organization 1: Groupe Médical Excellence (Dakar, Thiès, Mbour)
        $org = Organization::create([
            'name' => 'Groupe Médical Excellence',
            'slug' => 'groupe-medical-excellence',
            'email' => 'direction@excellence.sn',
            'phone' => '+221 33 820 10 20',
            'address' => 'Avenue Cheikh Anta Diop',
            'city' => 'Dakar',
            'country' => 'Sénégal',
            'status' => 'active',
        ]);

        $dakar = Clinic::create([
            'organization_id' => $org->id,
            'name' => 'Clinique de Dakar',
            'slug' => 'clinique-dakar',
            'code' => 'DKR',
            'city' => 'Dakar',
            'address' => 'Almadies, Route de Ngor',
            'phone' => '+221 33 820 10 21',
            'email' => 'dakar@excellence.sn',
            'opening_hours' => '08h00 - 18h00',
            'is_main' => true,
            'is_active' => true,
        ]);

        $thies = Clinic::create([
            'organization_id' => $org->id,
            'name' => 'Clinique de Thiès',
            'slug' => 'clinique-thies',
            'code' => 'THS',
            'city' => 'Thiès',
            'address' => 'Avenue Lamine Guèye',
            'phone' => '+221 33 951 20 30',
            'email' => 'thies@excellence.sn',
            'opening_hours' => '08h00 - 17h30',
            'is_main' => false,
            'is_active' => true,
        ]);

        $mbour = Clinic::create([
            'organization_id' => $org->id,
            'name' => 'Clinique de Mbour',
            'slug' => 'clinique-mbour',
            'code' => 'MBR',
            'city' => 'Mbour',
            'address' => 'Saly Portudal, Carrefour',
            'phone' => '+221 33 957 40 50',
            'email' => 'mbour@excellence.sn',
            'opening_hours' => '08h00 - 17h00',
            'is_main' => false,
            'is_active' => true,
        ]);

        foreach ([$dakar, $thies, $mbour] as $c) {
            ClinicSetting::create(['clinic_id' => $c->id]);
        }

        // Organization 2: Cabinet Dentaire Teranga
        $org2 = Organization::create([
            'name' => 'Cabinet Dentaire Teranga',
            'slug' => 'cabinet-dentaire-teranga',
            'email' => 'contact@terangadental.sn',
            'phone' => '+221 77 450 12 34',
            'city' => 'Dakar',
            'status' => 'active',
        ]);
        $teranga = Clinic::create([
            'organization_id' => $org2->id,
            'name' => 'Cabinet Dentaire Teranga — Plateau',
            'slug' => 'teranga-plateau',
            'code' => 'TRG',
            'city' => 'Dakar',
            'address' => 'Rue Carnot, Plateau',
            'phone' => '+221 77 450 12 34',
            'is_main' => true,
        ]);
        ClinicSetting::create(['clinic_id' => $teranga->id]);

        // Subscriptions & Payments
        $sub1 = Subscription::create([
            'organization_id' => $org->id,
            'plan_id' => $premium->id,
            'amount_fcfa' => $premium->price_fcfa,
            'addons_amount_fcfa' => 10000,
            'total_fcfa' => 50000,
            'status' => 'active',
            'starts_at' => now()->subDays(12)->toDateString(),
            'expires_at' => now()->addDays(18)->toDateString(),
            'grace_ends_at' => now()->addDays(25)->toDateString(),
            'active_addons' => ['whatsapp-pro'],
        ]);

        $pay1 = Payment::create([
            'organization_id' => $org->id,
            'subscription_id' => $sub1->id,
            'target_plan_id' => $premium->id,
            'reference' => 'PAY-WAVE2026',
            'method' => 'wave',
            'amount_fcfa' => 50000,
            'status' => 'confirmed',
            'provider_transaction_id' => 'WV-SN-99384712',
            'verified_by' => $superAdmin->id,
            'paid_at' => now()->subDays(12),
        ]);

        Invoice::create([
            'organization_id' => $org->id,
            'payment_id' => $pay1->id,
            'invoice_number' => 'FAC-2026-0001',
            'amount_fcfa' => 50000,
            'status' => 'paid',
            'description' => 'Abonnement ClinicFlow Premium + Option WhatsApp',
            'issued_at' => now()->subDays(12),
        ]);

        $sub2 = Subscription::create([
            'organization_id' => $org2->id,
            'plan_id' => $starter->id,
            'amount_fcfa' => $starter->price_fcfa,
            'addons_amount_fcfa' => 0,
            'total_fcfa' => $starter->price_fcfa,
            'status' => 'active',
            'starts_at' => now()->subDays(28)->toDateString(),
            'expires_at' => now()->addDays(2)->toDateString(),
        ]);

        Payment::create([
            'organization_id' => $org2->id,
            'subscription_id' => $sub2->id,
            'target_plan_id' => $standard->id,
            'reference' => 'PAY-OM4481',
            'method' => 'orange_money',
            'amount_fcfa' => 25000,
            'status' => 'pending_verification',
            'provider_transaction_id' => 'OM-20261224-7821',
            'proof_note' => 'Passage vers formule Standard — transfert effectué par Dr Sarr.',
        ]);

        // 4. Staff Users for Groupe Médical Excellence
        $orgAdmin = User::create([
            'organization_id' => $org->id,
            'clinic_id' => $dakar->id,
            'name' => 'Aminata Ba',
            'email' => 'admin@excellence.sn',
            'phone' => '+221 77 100 20 30',
            'password' => 'password',
            'role' => 'org_admin',
        ]);
        $orgAdmin->clinics()->attach([$dakar->id, $thies->id, $mbour->id]);

        $secretary = User::create([
            'organization_id' => $org->id,
            'clinic_id' => $dakar->id,
            'name' => 'Ndèye Fatou Gueye',
            'email' => 'secretaire@excellence.sn',
            'phone' => '+221 77 200 30 40',
            'password' => 'password',
            'role' => 'secretary',
        ]);
        $secretary->clinics()->attach([$dakar->id]);

        // Services (Dakar, Thiès, Mbour)
        $srvGen = Service::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Médecine générale', 'code' => 'MEDGEN', 'prefix' => 'A', 'duration_minutes' => 20, 'price_fcfa' => 15000, 'color' => '#14B8A6']);
        $srvPed = Service::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Pédiatrie', 'code' => 'PED', 'prefix' => 'P', 'duration_minutes' => 25, 'price_fcfa' => 20000, 'color' => '#06B6D4']);
        $srvGyn = Service::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Gynécologie', 'code' => 'GYN', 'prefix' => 'G', 'duration_minutes' => 30, 'price_fcfa' => 25000, 'color' => '#6366F1']);

        Service::create(['organization_id' => $org->id, 'clinic_id' => $thies->id, 'name' => 'Médecine générale', 'code' => 'MEDGEN', 'prefix' => 'A', 'duration_minutes' => 20, 'price_fcfa' => 12000, 'color' => '#14B8A6']);
        Service::create(['organization_id' => $org->id, 'clinic_id' => $mbour->id, 'name' => 'Médecine générale', 'code' => 'MEDGEN', 'prefix' => 'A', 'duration_minutes' => 20, 'price_fcfa' => 12000, 'color' => '#14B8A6']);

        // Doctors: Dr Diop, Dr Fall, Dr Ndiaye
        $uDiop = User::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Dr Diop', 'email' => 'diop@excellence.sn', 'phone' => '+221 77 301 01 01', 'password' => 'password', 'role' => 'doctor']);
        $uDiop->clinics()->attach([$dakar->id, $thies->id]);
        $diop = Doctor::create(['organization_id' => $org->id, 'user_id' => $uDiop->id, 'specialty' => 'Médecine générale', 'license_number' => 'SN-MED-2015-412', 'consultation_duration' => 20]);
        $diop->clinics()->attach([$dakar->id, $thies->id]);
        $diop->services()->attach([$srvGen->id]);

        $uFall = User::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Dr Fall', 'email' => 'fall@excellence.sn', 'phone' => '+221 77 302 02 02', 'password' => 'password', 'role' => 'doctor']);
        $uFall->clinics()->attach([$dakar->id]);
        $fall = Doctor::create(['organization_id' => $org->id, 'user_id' => $uFall->id, 'specialty' => 'Pédiatrie', 'license_number' => 'SN-PED-2018-108', 'consultation_duration' => 25]);
        $fall->clinics()->attach([$dakar->id]);
        $fall->services()->attach([$srvPed->id]);

        $uNdiaye = User::create(['organization_id' => $org->id, 'clinic_id' => $dakar->id, 'name' => 'Dr Ndiaye', 'email' => 'ndiaye@excellence.sn', 'phone' => '+221 77 303 03 03', 'password' => 'password', 'role' => 'doctor']);
        $uNdiaye->clinics()->attach([$dakar->id, $mbour->id]);
        $ndiaye = Doctor::create(['organization_id' => $org->id, 'user_id' => $uNdiaye->id, 'specialty' => 'Gynécologie', 'license_number' => 'SN-GYN-2016-289', 'consultation_duration' => 30]);
        $ndiaye->clinics()->attach([$dakar->id, $mbour->id]);
        $ndiaye->services()->attach([$srvGyn->id]);

        // Schedules for Dr Diop (Mon-Sat per spec)
        foreach ([1, 2, 3, 4, 5, 6] as $day) {
            Schedule::create([
                'organization_id' => $org->id,
                'clinic_id' => $dakar->id,
                'doctor_id' => $diop->id,
                'day_of_week' => $day,
                'morning_start' => $day === 6 ? '09:00' : '08:00',
                'morning_end' => $day === 6 ? '13:00' : '12:00',
                'afternoon_start' => in_array($day, [3, 6], true) ? null : '14:00',
                'afternoon_end' => in_array($day, [3, 6], true) ? null : '17:00',
                'status' => 'approved',
            ]);
        }

        // 5. Patients (Mamadou Ndiaye PAT-000125 with optional account)
        $uPatient = User::create([
            'organization_id' => $org->id,
            'clinic_id' => $dakar->id,
            'name' => 'Mamadou Ndiaye',
            'email' => 'mamadou.ndiaye@patient.sn',
            'phone' => '77 512 34 56',
            'password' => 'password',
            'role' => 'patient',
        ]);

        $mamadou = Patient::create([
            'organization_id' => $org->id,
            'primary_clinic_id' => $mbour->id,
            'user_id' => $uPatient->id,
            'record_number' => 'PAT-000125',
            'first_name' => 'Mamadou',
            'last_name' => 'Ndiaye',
            'birth_date' => '1988-04-12',
            'gender' => 'M',
            'phone' => '77 512 34 56',
            'email' => 'mamadou.ndiaye@patient.sn',
            'address' => 'Mermoz, Sacré-Cœur',
            'city' => 'Dakar',
            'blood_group' => 'O+',
            'allergies' => 'Pénicilline',
            'consent_shared_record' => true,
        ]);

        $aissatou = Patient::create(['organization_id' => $org->id, 'primary_clinic_id' => $dakar->id, 'record_number' => 'PAT-000126', 'first_name' => 'Aïssatou', 'last_name' => 'Sow', 'birth_date' => '1994-09-21', 'gender' => 'F', 'phone' => '77 634 11 22', 'city' => 'Dakar', 'blood_group' => 'A+', 'consent_shared_record' => true]);
        $ibrahima = Patient::create(['organization_id' => $org->id, 'primary_clinic_id' => $dakar->id, 'record_number' => 'PAT-000127', 'first_name' => 'Ibrahima', 'last_name' => 'Fall', 'birth_date' => '1979-11-05', 'gender' => 'M', 'phone' => '78 441 90 12', 'city' => 'Thiès', 'blood_group' => 'B+', 'consent_shared_record' => true]);
        $fatou = Patient::create(['organization_id' => $org->id, 'primary_clinic_id' => $dakar->id, 'record_number' => 'PAT-000128', 'first_name' => 'Fatou', 'last_name' => 'Diallo', 'birth_date' => '2001-02-18', 'gender' => 'F', 'phone' => '76 310 55 88', 'city' => 'Dakar', 'consent_shared_record' => true]);

        // 6. Appointments (today + upcoming)
        $today = now()->toDateString();
        $rdv1 = Appointment::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'patient_id' => $mamadou->id,
            'doctor_id' => $diop->id, 'service_id' => $srvGen->id, 'booking_code' => 'RDV-0025',
            'scheduled_date' => $today, 'scheduled_time' => '09:00', 'end_time' => '09:20',
            'duration_minutes' => 20, 'status' => 'in_consultation', 'source' => 'online_account',
            'reason' => 'Suivi tension artérielle',
        ]);

        $rdv2 = Appointment::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'patient_id' => $ibrahima->id,
            'doctor_id' => $diop->id, 'service_id' => $srvGen->id, 'booking_code' => 'RDV-0026',
            'scheduled_date' => $today, 'scheduled_time' => '09:30', 'end_time' => '09:50',
            'duration_minutes' => 20, 'status' => 'arrived', 'source' => 'online_guest',
            'reason' => 'Consultation générale',
        ]);

        Appointment::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'patient_id' => $fatou->id,
            'doctor_id' => $fall->id, 'service_id' => $srvPed->id, 'booking_code' => 'RDV-0027',
            'scheduled_date' => $today, 'scheduled_time' => '10:30', 'end_time' => '10:55',
            'duration_minutes' => 25, 'status' => 'confirmed', 'source' => 'secretary',
            'reason' => 'Vaccination & suivi',
        ]);

        // 7. Hybrid Queue Tickets
        QueueTicket::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'service_id' => $srvGen->id,
            'doctor_id' => $diop->id, 'patient_id' => $mamadou->id, 'appointment_id' => $rdv1->id,
            'ticket_number' => 'RDV-0025', 'type' => 'appointment', 'queue_date' => $today,
            'slot_order' => 1, 'estimated_time' => '09:00', 'estimated_wait_minutes' => 0,
            'priority_medical' => 'normal', 'priority_admin' => 'normal', 'status' => 'in_consultation',
            'started_at' => now()->subMinutes(8),
        ]);

        QueueTicket::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'service_id' => $srvGen->id,
            'doctor_id' => $diop->id, 'patient_id' => $aissatou->id,
            'ticket_number' => 'A-014', 'type' => 'walk_in', 'queue_date' => $today,
            'slot_order' => 2, 'estimated_time' => '09:20', 'estimated_wait_minutes' => 12,
            'priority_medical' => 'urgent', 'priority_admin' => 'normal', 'status' => 'called',
            'called_at' => now()->subMinutes(2),
            'notes' => 'Forte fièvre signalée à l’accueil — priorité médicale.',
        ]);

        QueueTicket::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'service_id' => $srvGen->id,
            'doctor_id' => $diop->id, 'patient_id' => $ibrahima->id, 'appointment_id' => $rdv2->id,
            'ticket_number' => 'RDV-0026', 'type' => 'appointment', 'queue_date' => $today,
            'slot_order' => 3, 'estimated_time' => '09:30', 'estimated_wait_minutes' => 25,
            'priority_medical' => 'normal', 'priority_admin' => 'elderly', 'status' => 'waiting',
        ]);

        QueueTicket::create([
            'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'service_id' => $srvGen->id,
            'doctor_id' => $diop->id, 'patient_id' => $fatou->id,
            'ticket_number' => 'A-015', 'type' => 'walk_in', 'queue_date' => $today,
            'slot_order' => 4, 'estimated_time' => '09:50', 'estimated_wait_minutes' => 40,
            'priority_medical' => 'normal', 'priority_admin' => 'normal', 'status' => 'waiting',
        ]);

        // 8. Structured Consultation (showing cross-site Mbour -> Dakar record!)
        $cons = Consultation::create([
            'organization_id' => $org->id,
            'clinic_id' => $mbour->id,
            'patient_id' => $mamadou->id,
            'doctor_id' => $diop->id,
            'consultation_date' => now()->subDays(14),
            'chief_complaint' => 'Contrôle annuel et fatigue passagère',
            'symptoms' => 'Asthénie modérée depuis 5 jours, tension légèrement élevée. Examen cardio-pulmonaire normal.',
            'vitals' => [
                'temperature' => '37.1',
                'blood_pressure' => '135/85',
                'heart_rate' => '78',
                'weight' => '76',
                'spo2' => '98',
            ],
            'clinical_summary' => 'Bilan sanguin prescrit et suivi recommandé à 14 jours (possible à Dakar ou Mbour via dossier partagé).',
            'follow_up_date' => $today,
            'status' => 'completed',
        ]);

        $cons->diagnoses()->create([
            'code' => 'I10',
            'label' => 'Hypertension artérielle légère à surveiller',
            'severity' => 'mild',
        ]);

        $cons->prescriptions()->create([
            'medication' => 'Paracétamol',
            'dosage' => '1000 mg',
            'frequency' => '3 fois / jour si besoin',
            'duration' => '5 jours',
        ]);

        // 9. Notifications
        ClinicNotification::insert([
            [
                'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'patient_id' => $mamadou->id,
                'recipient_name' => 'Mamadou Ndiaye', 'recipient_contact' => '77 512 34 56',
                'event_type' => 'appointment_reminder', 'channel' => 'whatsapp',
                'subject' => 'Rappel de rendez-vous',
                'message' => 'Bonjour Mamadou, rappel de votre RDV avec Dr Diop à 09h00 (Médecine générale).',
                'status' => 'delivered', 'attempts' => 1, 'sent_at' => now()->subHours(2),
                'created_at' => now()->subHours(2), 'updated_at' => now()->subHours(2),
            ],
            [
                'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'patient_id' => $ibrahima->id,
                'recipient_name' => 'Ibrahima Fall', 'recipient_contact' => '78 441 90 12',
                'event_type' => 'appointment_confirmed', 'channel' => 'sms',
                'subject' => null,
                'message' => 'Confirmation RDV-0026 — Dr Diop, Clinique de Dakar à 09h30.',
                'status' => 'delivered', 'attempts' => 1, 'sent_at' => now()->subDay(),
                'created_at' => now()->subDay(), 'updated_at' => now()->subDay(),
            ],
        ]);

        // 10. Audit Logs
        AuditLog::insert([
            [
                'organization_id' => $org->id, 'clinic_id' => $mbour->id, 'user_id' => $uDiop->id,
                'user_name' => 'Dr Diop', 'user_role' => 'doctor',
                'action' => 'consultation.created', 'entity_type' => 'patient', 'entity_id' => $mamadou->id,
                'description' => 'Consultation structurée enregistrée à la Clinique de Mbour (PAT-000125)',
                'ip_address' => '127.0.0.1', 'created_at' => now()->subDays(14), 'updated_at' => now()->subDays(14),
            ],
            [
                'organization_id' => $org->id, 'clinic_id' => $dakar->id, 'user_id' => $orgAdmin->id,
                'user_name' => 'Aminata Ba', 'user_role' => 'org_admin',
                'action' => 'payment.confirmed', 'entity_type' => 'payment', 'entity_id' => $pay1->id,
                'description' => 'Abonnement Premium + WhatsApp actif via Wave',
                'ip_address' => '127.0.0.1', 'created_at' => now()->subDays(12), 'updated_at' => now()->subDays(12),
            ],
        ]);
    }
}
