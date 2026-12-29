export type Role =
  | 'super_admin'
  | 'org_admin'
  | 'clinic_admin'
  | 'secretary'
  | 'doctor'
  | 'patient';

export interface Organization {
  id: number;
  name: string;
  slug: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  status: 'active' | 'trial' | 'grace' | 'suspended' | 'expired';
  clinics_count?: number;
  users_count?: number;
  patients_count?: number;
  active_subscription?: Subscription | null;
}

export interface Clinic {
  id: number;
  organization_id: number;
  name: string;
  slug: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  email?: string;
  is_main: boolean;
  is_active: boolean;
  opening_hours?: string;
  default_slot_minutes?: number;
  max_walkin_ratio?: number;
}

export interface User {
  id: number;
  organization_id: number | null;
  clinic_id: number | null;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  roles: string[];
  permissions?: string[];
  is_active: boolean;
  specialty?: string;
  avatar_url?: string | null;
  avatar_initials?: string;
  organization?: Organization | null;
  clinic?: Clinic | null;
  clinics?: Clinic[];
}

export interface Service {
  id: number;
  clinic_id: number;
  name: string;
  code: string;
  prefix: string;
  description?: string;
  duration_minutes: number;
  price_fcfa: number;
  color: string;
  is_active: boolean;
}

export interface Doctor {
  id: number;
  user_id: number;
  organization_id: number;
  name: string;
  email: string;
  phone?: string;
  avatar_url?: string | null;
  specialty: string;
  license_number?: string;
  bio?: string;
  consultation_duration: number;
  allow_self_schedule: boolean;
  is_active: boolean;
  services: Service[];
  clinics: Clinic[];
  schedules?: Schedule[];
}

export interface Schedule {
  id: number;
  doctor_id: number;
  clinic_id: number;
  day_of_week: number; // 1 = Monday .. 7 = Sunday
  morning_start?: string | null;
  morning_end?: string | null;
  afternoon_start?: string | null;
  afternoon_end?: string | null;
  is_active: boolean;
  status: 'approved' | 'pending' | 'rejected';
}

export interface ScheduleException {
  id: number;
  doctor_id: number;
  doctor_name?: string;
  clinic_id: number;
  date: string;
  start_time?: string | null;
  end_time?: string | null;
  type: 'leave' | 'meeting' | 'absence' | 'block';
  reason?: string;
  status: 'approved' | 'pending' | 'rejected';
}

export interface Patient {
  id: number;
  organization_id: number;
  primary_clinic_id: number;
  primary_clinic_name?: string;
  record_number: string;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_url?: string | null;
  birth_date: string;
  gender: 'M' | 'F' | 'O';
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  blood_group?: string;
  allergies?: string;
  chronic_conditions?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  consent_shared_record: boolean;
  consultations_count?: number;
  appointments_count?: number;
  last_visit_at?: string | null;
  created_at?: string;
}

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'arrived'
  | 'in_consultation'
  | 'completed'
  | 'cancelled'
  | 'rescheduled'
  | 'no_show';

export interface Appointment {
  id: number;
  organization_id: number;
  clinic_id: number;
  clinic_name?: string;
  patient_id: number;
  patient_name: string;
  patient_phone: string;
  patient_record_number: string;
  doctor_id: number;
  doctor_name: string;
  service_id: number;
  service_name: string;
  booking_code: string;
  scheduled_date: string;
  scheduled_time: string;
  end_time: string;
  duration_minutes: number;
  status: AppointmentStatus;
  source: 'online_guest' | 'online_account' | 'secretary' | 'doctor';
  reason?: string;
  notes?: string;
  delay_minutes?: number;
  created_at?: string;
}

export type QueueStatus = 'waiting' | 'called' | 'in_consultation' | 'completed' | 'cancelled' | 'no_show';
export type PriorityMedical = 'normal' | 'priority' | 'urgent';

export interface QueueTicket {
  id: number;
  organization_id: number;
  clinic_id: number;
  service_id: number;
  service_name: string;
  doctor_id: number | null;
  doctor_name?: string | null;
  patient_id: number;
  patient_name: string;
  patient_record_number: string;
  patient_phone?: string;
  appointment_id?: number | null;
  ticket_number: string;
  type: 'appointment' | 'walk_in';
  queue_date: string;
  slot_order: number;
  estimated_time: string;
  estimated_wait_minutes: number;
  patients_ahead?: number;
  priority_medical: PriorityMedical;
  priority_admin: 'normal' | 'vip' | 'elderly' | 'pregnant';
  status: QueueStatus;
  arrival_time: string;
  called_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  delay_minutes: number;
  notes?: string;
}

export interface VitalSigns {
  temperature?: string;
  blood_pressure?: string;
  heart_rate?: string;
  weight?: string;
  height?: string;
  spo2?: string;
  respiratory_rate?: string;
}

export interface Diagnosis {
  id?: number;
  code?: string;
  label: string;
  severity?: 'mild' | 'moderate' | 'severe';
  notes?: string;
}

export interface Prescription {
  id?: number;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface MedicalDocument {
  id: number;
  consultation_id?: number | null;
  patient_id: number;
  title: string;
  category: 'lab' | 'imaging' | 'prescription' | 'report' | 'other';
  file_name: string;
  mime_type: string;
  size_kb: number;
  uploaded_by_name?: string;
  created_at: string;
}

export interface Consultation {
  id: number;
  organization_id: number;
  clinic_id: number;
  clinic_name?: string;
  patient_id: number;
  patient_name: string;
  patient_record_number: string;
  doctor_id: number;
  doctor_name: string;
  doctor_specialty?: string;
  appointment_id?: number | null;
  queue_ticket_id?: number | null;
  service_name?: string;
  consultation_date: string;
  chief_complaint: string; // Motif de consultation
  symptoms: string; // Symptômes et observations
  vitals: VitalSigns; // Constantes
  clinical_summary: string; // Compte rendu
  follow_up_date?: string | null;
  status: 'in_progress' | 'completed';
  diagnoses: Diagnosis[];
  prescriptions: Prescription[];
  documents: MedicalDocument[];
  created_at?: string;
}

export interface NotificationItem {
  id: number;
  organization_id: number;
  clinic_id?: number | null;
  patient_id?: number | null;
  recipient_name: string;
  recipient_contact: string;
  event_type: 'appointment_confirmed' | 'appointment_reminder' | 'appointment_cancelled' | 'doctor_delay' | 'ticket_created' | 'ticket_called';
  channel: 'sms' | 'whatsapp' | 'email' | 'app';
  subject?: string;
  message: string;
  status: 'pending' | 'sent' | 'delivered' | 'failed';
  attempts: number;
  scheduled_for?: string | null;
  sent_at?: string | null;
  created_at: string;
}

export interface SubscriptionPlan {
  id: number;
  name: string;
  slug: string;
  price_fcfa: number;
  billing_cycle: 'monthly' | 'yearly';
  max_clinics: number;
  max_doctors: number;
  max_staff: number;
  storage_gb: number;
  included_sms: number;
  features: string[];
  is_popular?: boolean;
  is_active: boolean;
}

export interface SubscriptionAddon {
  id: number;
  name: string;
  slug: string;
  price_fcfa: number;
  unit: string;
  description: string;
}

export interface Subscription {
  id: number;
  organization_id: number;
  organization_name?: string;
  plan_id: number;
  plan_name: string;
  plan_slug?: string;
  amount_fcfa: number;
  addons_amount_fcfa: number;
  total_fcfa: number;
  status: 'active' | 'trial' | 'grace' | 'suspended' | 'expired';
  starts_at: string;
  expires_at: string;
  grace_ends_at?: string | null;
  auto_renew: boolean;
  active_addons?: string[];
}

export interface Payment {
  id: number;
  organization_id: number;
  organization_name?: string;
  subscription_id: number;
  reference: string;
  method: 'wave' | 'orange_money' | 'card' | 'bank_transfer' | 'manual';
  amount_fcfa: number;
  status: 'pending' | 'pending_verification' | 'confirmed' | 'rejected' | 'refunded';
  provider_transaction_id?: string | null;
  proof_note?: string | null;
  verified_by_name?: string | null;
  paid_at?: string | null;
  created_at: string;
}

export interface Invoice {
  id: number;
  organization_id: number;
  organization_name?: string;
  payment_id: number;
  invoice_number: string;
  amount_fcfa: number;
  status: 'paid' | 'issued' | 'cancelled';
  issued_at: string;
  description: string;
}

export interface AuditLog {
  id: number;
  organization_id: number | null;
  organization_name?: string;
  clinic_id: number | null;
  clinic_name?: string;
  user_id: number | null;
  user_name: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id?: number | null;
  description: string;
  ip_address?: string;
  created_at: string;
}
