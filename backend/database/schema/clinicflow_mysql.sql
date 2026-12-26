-- ============================================================================
-- ClinicFlow SaaS — Schéma MySQL 8.0 Multi-Tenant (3 niveaux)
-- Plateforme SaaS -> Organisation -> Établissements (Cliniques / Annexes)
-- Encodage : utf8mb4_unicode_ci | Moteur : InnoDB
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `clinicflow`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `clinicflow`;

CREATE TABLE IF NOT EXISTS `organizations` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `phone` VARCHAR(40) NOT NULL,
  `address` VARCHAR(255) NULL,
  `city` VARCHAR(100) NOT NULL DEFAULT 'Dakar',
  `country` VARCHAR(100) NOT NULL DEFAULT 'Sénégal',
  `status` VARCHAR(30) NOT NULL DEFAULT 'trial',
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  INDEX `idx_org_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `clinics` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `organization_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `code` VARCHAR(20) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `address` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(255) NULL,
  `opening_hours` VARCHAR(100) NOT NULL DEFAULT '08h00 - 18h00',
  `default_slot_minutes` SMALLINT UNSIGNED NOT NULL DEFAULT 20,
  `is_main` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  INDEX `idx_clinics_org_active` (`organization_id`, `is_active`),
  CONSTRAINT `fk_clinics_org` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `patients` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `organization_id` BIGINT UNSIGNED NOT NULL,
  `primary_clinic_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `record_number` VARCHAR(30) NOT NULL,
  `first_name` VARCHAR(255) NOT NULL,
  `last_name` VARCHAR(255) NOT NULL,
  `birth_date` DATE NULL,
  `gender` VARCHAR(5) NOT NULL DEFAULT 'M',
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(255) NULL,
  `address` VARCHAR(255) NULL,
  `city` VARCHAR(100) NULL,
  `blood_group` VARCHAR(10) NULL,
  `allergies` TEXT NULL,
  `chronic_conditions` TEXT NULL,
  `emergency_contact_name` VARCHAR(255) NULL,
  `emergency_contact_phone` VARCHAR(40) NULL,
  `consent_shared_record` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  UNIQUE KEY `uq_org_record_number` (`organization_id`, `record_number`),
  INDEX `idx_patients_search` (`organization_id`, `last_name`, `first_name`),
  INDEX `idx_patients_phone` (`phone`),
  CONSTRAINT `fk_patients_org` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_patients_clinic` FOREIGN KEY (`primary_clinic_id`) REFERENCES `clinics`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `organization_id` BIGINT UNSIGNED NULL,
  `clinic_id` BIGINT UNSIGNED NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `user_name` VARCHAR(255) NOT NULL,
  `user_role` VARCHAR(40) NOT NULL,
  `action` VARCHAR(60) NOT NULL,
  `entity_type` VARCHAR(60) NOT NULL,
  `entity_id` BIGINT UNSIGNED NULL,
  `description` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  INDEX `idx_audit_entity` (`organization_id`, `entity_type`, `entity_id`),
  INDEX `idx_audit_action` (`action`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Note : Les tables complètes (services, doctors, schedules, schedule_exceptions,
-- appointments, queue_tickets, consultations, diagnoses, prescriptions,
-- medical_documents, notifications, subscription_plans, subscription_addons,
-- subscriptions, payments, invoices, clinic_settings, clinic_user, personal_access_tokens)
-- sont générées de façon exhaustive et idempotente par :
--   php artisan migrate --seed
