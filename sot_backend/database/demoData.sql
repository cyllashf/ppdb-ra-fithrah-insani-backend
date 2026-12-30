-- ============================================================================
-- demoData.sql — Skema Database & Data Demo Sistem Informasi PPDB
-- Lembaga   : RA. Fithrah Insani (Data Fiktif / Simulasi)
-- Sumber    : src/data/dummyData.js + kebutuhan operasional frontend aktif
--             (Registration.jsx, Status.jsx, Announcements.jsx, AdminDashboard.jsx)
-- Engine    : MySQL 8.0+ / InnoDB / utf8mb4_unicode_ci
-- Catatan   : - Seluruh data bersifat fiktif / placeholder demo.
--             - Tidak menggunakan reserved keywords SQL sebagai nama kolom.
--             - Aman dijalankan berulang (idempotent: CREATE TABLE IF NOT EXISTS
--               & INSERT ... ON DUPLICATE KEY UPDATE / INSERT IGNORE).
--             - Hash password akun demo pada tabel `users` adalah PLACEHOLDER;
--               skrip seed Phase 2 (bcryptjs) WAJIB dijalankan untuk mengisi hash
--               valid sebelum fitur login digunakan.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ppdb_ra_fithrah_insani`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ppdb_ra_fithrah_insani`;

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ----------------------------------------------------------------------------
-- 1. Tabel Operasional: users (Akun Petugas Admin & Panitia)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `user_role` ENUM('admin', 'panitia') NOT NULL DEFAULT 'panitia',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_role_active` (`user_role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabel Master: institution_profiles (Dari INSTITUTION & HERO dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `institution_profiles` (
  `id` TINYINT UNSIGNED NOT NULL,
  `institution_name` VARCHAR(120) NOT NULL,
  `full_name` VARCHAR(180) NOT NULL,
  `ministry` VARCHAR(180) NOT NULL,
  `npsn` VARCHAR(20) NOT NULL,
  `accreditation` VARCHAR(100) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `active_period` VARCHAR(150) NOT NULL,
  `address` TEXT NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `service_hours` VARCHAR(120) NOT NULL,
  `headmaster` VARCHAR(150) NOT NULL,
  `hero_title` VARCHAR(180) NOT NULL,
  `hero_subtitle` VARCHAR(180) NOT NULL,
  `hero_description` TEXT NOT NULL,
  `hero_image_url` VARCHAR(255) NOT NULL,
  `hero_cta_text` VARCHAR(80) NOT NULL,
  `hero_cta_link` VARCHAR(120) NOT NULL,
  `hero_secondary_text` VARCHAR(80) NOT NULL,
  `hero_secondary_link` VARCHAR(120) NOT NULL,
  `updated_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_institution_updated_by`
    FOREIGN KEY (`updated_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabel Operasional: ppdb_settings (Konfigurasi Key-Value PPDB)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ppdb_settings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(80) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `value_type` ENUM('boolean', 'string', 'number', 'json') NOT NULL DEFAULT 'string',
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `updated_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ppdb_settings_key` (`setting_key`),
  CONSTRAINT `fk_settings_updated_by`
    FOREIGN KEY (`updated_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Tabel Konten: info_cards (Dari INFO_CARDS dummyData.js + tema Home.jsx)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `info_cards` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `icon_key` VARCHAR(40) NOT NULL,
  `card_title` VARCHAR(120) NOT NULL,
  `card_content` VARCHAR(255) NOT NULL,
  `theme_variant` ENUM('green', 'yellow', 'pink') NOT NULL DEFAULT 'green',
  `badge_label` VARCHAR(60) NOT NULL DEFAULT 'Informasi',
  `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_info_cards_active_order` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Tabel Konten: registration_steps (Dari STEPS dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `registration_steps` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `step_number` TINYINT UNSIGNED NOT NULL,
  `step_label` VARCHAR(120) NOT NULL,
  `step_description` TEXT NOT NULL,
  `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_registration_steps_number` (`step_number`),
  KEY `idx_steps_active_order` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Tabel Master: program_classes (Dari CLASSES dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `program_classes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `program_code` VARCHAR(20) NOT NULL,
  `program_name` VARCHAR(100) NOT NULL,
  `age_range` VARCHAR(60) NOT NULL,
  `teacher_ratio` VARCHAR(60) NOT NULL,
  `curriculum_focus` TEXT NOT NULL,
  `quota_label` VARCHAR(60) NOT NULL,
  `quota_capacity` INT UNSIGNED NOT NULL DEFAULT 20,
  `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_program_classes_code` (`program_code`),
  UNIQUE KEY `uq_program_classes_name` (`program_name`),
  KEY `idx_program_active_order` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Tabel Konten: ppdb_schedules (Dari SCHEDULE_TABLE dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ppdb_schedules` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `stage_title` VARCHAR(160) NOT NULL,
  `date_label` VARCHAR(100) NOT NULL,
  `status_label` VARCHAR(80) NOT NULL,
  `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_schedules_active_order` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Tabel Konten: ppdb_requirements (Dari REQUIREMENTS dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ppdb_requirements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `requirement_text` VARCHAR(255) NOT NULL,
  `is_mandatory` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_requirements_active_order` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Tabel Konten: announcements (Dari ANNOUNCEMENTS dummyData.js)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `published_date_text` VARCHAR(60) NOT NULL,
  `published_at` DATE NOT NULL,
  `category` ENUM('Jadwal', 'Informasi', 'PPDB') NOT NULL DEFAULT 'Informasi',
  `title` VARCHAR(200) NOT NULL,
  `summary` TEXT NOT NULL,
  `body_content` TEXT NULL DEFAULT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `updated_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_announcements_published` (`is_published`, `category`, `published_at`),
  CONSTRAINT `fk_announcements_created_by`
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_announcements_updated_by`
    FOREIGN KEY (`updated_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Tabel Operasional: registration_counters (Generator Nomor Atomik)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `registration_counters` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `academic_year` VARCHAR(20) NOT NULL,
  `prefix_code` VARCHAR(30) NOT NULL,
  `last_number` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_counter_year_prefix` (`academic_year`, `prefix_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Tabel Transaksi Inti: applicants (Dari SAMPLE_APPLICANTS & Registration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `applicants` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `registration_no` VARCHAR(32) NOT NULL,
  `student_name` VARCHAR(150) NOT NULL,
  `nickname` VARCHAR(80) NOT NULL,
  `nik` CHAR(16) NOT NULL,
  `gender` ENUM('Laki-laki', 'Perempuan') NOT NULL,
  `birth_place` VARCHAR(100) NOT NULL,
  `birth_date` DATE NOT NULL,
  `program_class_id` INT UNSIGNED NULL DEFAULT NULL,
  `program_name` VARCHAR(100) NOT NULL,
  `father_name` VARCHAR(150) NOT NULL DEFAULT '',
  `mother_name` VARCHAR(150) NOT NULL DEFAULT '',
  `parent_name` VARCHAR(150) NOT NULL,
  `parent_phone` VARCHAR(30) NOT NULL,
  `parent_job` VARCHAR(100) NOT NULL DEFAULT '',
  `home_address` TEXT NOT NULL,
  `agree_terms` TINYINT(1) NOT NULL DEFAULT 1,
  `registration_date` DATE NOT NULL,
  `applicant_status` ENUM('Menunggu', 'Diproses', 'Perlu Perbaikan', 'Diterima', 'Ditolak') NOT NULL DEFAULT 'Menunggu',
  `status_note` TEXT NULL DEFAULT NULL,
  `verified_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `verified_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_applicants_reg_no` (`registration_no`),
  UNIQUE KEY `uq_applicants_nik` (`nik`),
  KEY `idx_applicants_status` (`applicant_status`),
  KEY `idx_applicants_program` (`program_class_id`),
  KEY `idx_applicants_reg_date` (`registration_date`),
  KEY `idx_applicants_student_name` (`student_name`),
  CONSTRAINT `fk_applicants_program_class`
    FOREIGN KEY (`program_class_id`) REFERENCES `program_classes` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_applicants_verified_by`
    FOREIGN KEY (`verified_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Tabel Transaksi: applicant_documents (Metadata Berkas KK, KTP Orang Tua, Akta Kelahiran)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `applicant_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `doc_type` ENUM('berkas_kk', 'berkas_ktp_orang_tua', 'berkas_akta_kelahiran') NOT NULL,
  `doc_label` VARCHAR(100) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NULL DEFAULT NULL,
  `mime_type` VARCHAR(100) NULL DEFAULT NULL,
  `file_size` INT UNSIGNED NULL DEFAULT NULL,
  `verification_status` ENUM(
    'Sedang Ditinjau',
    'Lengkap & Terverifikasi',
    'Perlu Perbaikan (Buram)'
  ) NOT NULL DEFAULT 'Sedang Ditinjau',
  `remarks` TEXT NULL DEFAULT NULL,
  `verified_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `verified_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_applicant_doc_type` (`applicant_id`, `doc_type`),
  KEY `idx_documents_status` (`verification_status`),
  CONSTRAINT `fk_documents_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_documents_verified_by`
    FOREIGN KEY (`verified_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Tabel Audit Histori: applicant_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `applicant_status_history` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `previous_status` VARCHAR(40) NULL DEFAULT NULL,
  `new_status` VARCHAR(40) NOT NULL,
  `change_note` TEXT NULL DEFAULT NULL,
  `changed_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `changed_by_name` VARCHAR(150) NOT NULL DEFAULT 'Sistem',
  `changed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_history_applicant_time` (`applicant_id`, `changed_at`),
  CONSTRAINT `fk_history_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_history_user`
    FOREIGN KEY (`changed_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. Tabel Audit Gateway: whatsapp_logs (Fonnte)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `whatsapp_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `target_phone` VARCHAR(30) NOT NULL,
  `message_body` TEXT NOT NULL,
  `gateway_provider` VARCHAR(50) NOT NULL DEFAULT 'fonnte',
  `delivery_status` ENUM('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
  `provider_response` TEXT NULL DEFAULT NULL,
  `sent_by_user_id` INT UNSIGNED NULL DEFAULT NULL,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wa_logs_applicant` (`applicant_id`),
  KEY `idx_wa_logs_status_time` (`delivery_status`, `sent_at`),
  CONSTRAINT `fk_wa_logs_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_wa_logs_sent_by`
    FOREIGN KEY (`sent_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================================
-- SEED DATA (Seluruh Data Fiktif / Demo dari src/data/dummyData.js)
-- ============================================================================

-- Seed 1: users
-- PENTING: `password_hash` di bawah adalah placeholder agar relasi FK tetap valid.
--          Akun dinonaktifkan (`is_active = 0`) sampai skrip seed Phase 2
--          (`backend/src/scripts/seedUsers.js`) mengisi hash bcryptjs valid
--          untuk kredensial demo (`admin`/`admin123` dan `panitia`/`panitia123`)
--          serta mengaktifkan `is_active = 1`.
INSERT INTO `users` (`id`, `username`, `password_hash`, `full_name`, `user_role`, `is_active`)
VALUES
  (1, 'admin', 'PLACEHOLDER_RUN_SEED_USERS_SCRIPT_FOR_ADMIN123', 'Administrator PPDB', 'admin', 0),
  (2, 'panitia', 'PLACEHOLDER_RUN_SEED_USERS_SCRIPT_FOR_PANITIA123', 'Panitia Penerimaan Santri', 'panitia', 0)
ON DUPLICATE KEY UPDATE
  `full_name` = VALUES(`full_name`),
  `user_role` = VALUES(`user_role`);

-- Seed 2: institution_profiles (INSTITUTION + HERO)
INSERT INTO `institution_profiles` (
  `id`, `institution_name`, `full_name`, `ministry`, `npsn`, `accreditation`,
  `academic_year`, `active_period`, `address`, `phone`, `email`, `service_hours`,
  `headmaster`, `hero_title`, `hero_subtitle`, `hero_description`, `hero_image_url`,
  `hero_cta_text`, `hero_cta_link`, `hero_secondary_text`, `hero_secondary_link`,
  `updated_by_user_id`
)
VALUES (
  1,
  'RA. Fithrah Insani',
  'Raudhatul Athfal Fithrah Insani',
  'Kementerian Agama Republik Indonesia',
  '69981234',
  'Terakreditasi A (BAN-PDM)',
  '2026/2027',
  'Gelombang I: 1 Maret – 30 April 2026',
  'Jl. Melati Indah No. 12, Antapani, Kota Bandung, Jawa Barat 40291',
  '0812-3456-7890',
  'ppdb@rafithrahinsani.sch.id',
  'Senin – Jumat, 08.00 – 14.30 WIB',
  'Dra. Hj. Siti Khadijah, M.Pd.',
  'Penerimaan Peserta Didik Baru',
  'Tahun Ajaran 2026/2027 • RA. Fithrah Insani',
  'Selamat datang di portal resmi Sistem Informasi PPDB RA. Fithrah Insani. Kami menyelenggarakan pendidikan anak usia dini berbasis nilai-nilai fitrah Islami, pembiasaan adab, dan kurikulum ramah anak yang terpercaya.',
  'https://picsum.photos/seed/school/1200/600',
  'Formulir Pendaftaran',
  '/registration',
  'Lihat Pengumuman',
  '/announcements',
  1
)
ON DUPLICATE KEY UPDATE
  `institution_name` = VALUES(`institution_name`),
  `full_name` = VALUES(`full_name`),
  `ministry` = VALUES(`ministry`),
  `npsn` = VALUES(`npsn`),
  `accreditation` = VALUES(`accreditation`),
  `academic_year` = VALUES(`academic_year`),
  `active_period` = VALUES(`active_period`),
  `address` = VALUES(`address`),
  `phone` = VALUES(`phone`),
  `email` = VALUES(`email`),
  `service_hours` = VALUES(`service_hours`),
  `headmaster` = VALUES(`headmaster`),
  `hero_title` = VALUES(`hero_title`),
  `hero_subtitle` = VALUES(`hero_subtitle`),
  `hero_description` = VALUES(`hero_description`),
  `hero_image_url` = VALUES(`hero_image_url`),
  `hero_cta_text` = VALUES(`hero_cta_text`),
  `hero_cta_link` = VALUES(`hero_cta_link`),
  `hero_secondary_text` = VALUES(`hero_secondary_text`),
  `hero_secondary_link` = VALUES(`hero_secondary_link`);

-- Seed 3: ppdb_settings
INSERT INTO `ppdb_settings` (`setting_key`, `setting_value`, `value_type`, `description`, `updated_by_user_id`)
VALUES
  ('registration_open', 'true', 'boolean', 'Status buka/tutup formulir pendaftaran online publik.', 1),
  ('academic_year_active', '2026/2027', 'string', 'Tahun ajaran aktif PPDB saat ini.', 1),
  ('registration_prefix', 'RAFI-2026', 'string', 'Awalan nomor pendaftaran otomatis.', 1),
  ('max_applicants_per_day', '50', 'number', 'Batas operasional estimasi pendaftar harian (referensi panitia).', 1),
  ('whatsapp_auto_notify', 'false', 'boolean', 'Kirim notifikasi WhatsApp otomatis saat status berubah (opsional Fonnte).', 1),
  ('demo_mode_notice', 'true', 'boolean', 'Penanda bahwa data sekolah dan contoh pendaftar bersifat simulasi demo.', 1)
ON DUPLICATE KEY UPDATE
  `description` = VALUES(`description`),
  `value_type` = VALUES(`value_type`);

-- Seed 4: info_cards (INFO_CARDS)
INSERT INTO `info_cards` (`id`, `icon_key`, `card_title`, `card_content`, `theme_variant`, `badge_label`, `sort_order`, `is_active`)
VALUES
  (1, 'calendar', 'Jadwal Gelombang I', 'Pendaftaran online & penyerahan berkas dibuka 1 Maret s/d 30 April 2026.', 'green', 'Agenda PPDB', 1, 1),
  (2, 'clipboard', 'Persyaratan Berkas', 'Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.', 'yellow', 'Administrasi', 2, 1),
  (3, 'school', 'Profil & Akreditasi', 'Terakreditasi A, guru bersertifikasi PAUD, fasilitas sentra bermain ramah anak.', 'pink', 'Legalitas Resmi', 3, 1)
ON DUPLICATE KEY UPDATE
  `icon_key` = VALUES(`icon_key`),
  `card_title` = VALUES(`card_title`),
  `card_content` = VALUES(`card_content`),
  `theme_variant` = VALUES(`theme_variant`),
  `badge_label` = VALUES(`badge_label`),
  `sort_order` = VALUES(`sort_order`);

-- Seed 5: registration_steps (STEPS)
INSERT INTO `registration_steps` (`id`, `step_number`, `step_label`, `step_description`, `sort_order`, `is_active`)
VALUES
  (1, 1, 'Pendaftaran Online', 'Orang tua mengisi formulir identitas calon santri dan data wali secara lengkap.', 1, 1),
  (2, 2, 'Pemeriksaan Dokumen', 'Panitia memverifikasi kelengkapan berkas Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.', 2, 1),
  (3, 3, 'Observasi Ramah Anak', 'Sesi tatap muka santai untuk mengenali kesiapan motorik, adab, dan bahasa ananda.', 3, 1),
  (4, 4, 'Pengumuman & Daftar Ulang', 'Pengumuman hasil seleksi resmi dan konfirmasi daftar ulang bersama panitia PPDB.', 4, 1)
ON DUPLICATE KEY UPDATE
  `step_label` = VALUES(`step_label`),
  `step_description` = VALUES(`step_description`),
  `sort_order` = VALUES(`sort_order`);

-- Seed 6: program_classes (CLASSES)
INSERT INTO `program_classes` (
  `id`, `program_code`, `program_name`, `age_range`, `teacher_ratio`,
  `curriculum_focus`, `quota_label`, `quota_capacity`, `sort_order`, `is_active`
)
VALUES
  (1, 'KB', 'Kelompok Bermain (KB)', 'Usia 3 – 4 Tahun', '1 Guru : 7 Murid', 'Stimulasi sensori-motorik, sosialisasi mandiri, toilet training, dan pengenalan adab harian.', '20 Santri', 20, 1, 1),
  (2, 'RA-A', 'RA Kelompok A', 'Usia 4 – 5 Tahun', '1 Guru : 8 Murid', 'Pengembangan pra-keaksaraan, hafalan surat-surat pendek, doa harian, dan kreativitas sentra.', '30 Santri', 30, 2, 1),
  (3, 'RA-B', 'RA Kelompok B', 'Usia 5 – 6 Tahun', '1 Guru : 10 Murid', 'Kesiapan matang menuju jenjang SD/MI, logika dasar, kelancaran Iqro, dan kemandirian sholat.', '30 Santri', 30, 3, 1)
ON DUPLICATE KEY UPDATE
  `program_name` = VALUES(`program_name`),
  `age_range` = VALUES(`age_range`),
  `teacher_ratio` = VALUES(`teacher_ratio`),
  `curriculum_focus` = VALUES(`curriculum_focus`),
  `quota_label` = VALUES(`quota_label`),
  `quota_capacity` = VALUES(`quota_capacity`),
  `sort_order` = VALUES(`sort_order`);

-- Seed 7: ppdb_schedules (SCHEDULE_TABLE)
INSERT INTO `ppdb_schedules` (`id`, `stage_title`, `date_label`, `status_label`, `sort_order`, `is_active`)
VALUES
  (1, 'Pendaftaran Online Gelombang I', '1 Maret – 30 April 2026', 'Sedang Berlangsung', 1, 1),
  (2, 'Verifikasi Berkas Administrasi', '2 – 4 Mei 2026', 'Tahap Berikutnya', 2, 1),
  (3, 'Sesi Observasi Santri Ramah Anak', '5 – 8 Mei 2026', 'Tahap Berikutnya', 3, 1),
  (4, 'Rapat Penetapan Hasil Seleksi', '10 Mei 2026', 'Internal Panitia', 4, 1),
  (5, 'Pengumuman Hasil Resmi', '12 Mei 2026', 'Daring (Online)', 5, 1),
  (6, 'Pelaksanaan Daftar Ulang', '13 – 20 Mei 2026', 'Sekretariat PPDB', 6, 1)
ON DUPLICATE KEY UPDATE
  `stage_title` = VALUES(`stage_title`),
  `date_label` = VALUES(`date_label`),
  `status_label` = VALUES(`status_label`),
  `sort_order` = VALUES(`sort_order`);

-- Seed 8: ppdb_requirements (REQUIREMENTS)
INSERT INTO `ppdb_requirements` (`id`, `requirement_text`, `is_mandatory`, `sort_order`, `is_active`)
VALUES
  (1, 'Usia calon peserta didik minimal 3 tahun per 1 Juli 2026.', 1, 1, 1),
  (2, 'Satu lembar salinan Akta Kelahiran calon peserta didik.', 1, 2, 1),
  (3, 'Satu lembar salinan Kartu Keluarga (KK) terbaru.', 1, 3, 1),
  (4, 'Satu lembar salinan KTP kedua orang tua / wali murid.', 1, 4, 1),
  (5, 'Salinan buku catatan kesehatan / imunisasi (KIA) jika ada.', 0, 5, 1)
ON DUPLICATE KEY UPDATE
  `requirement_text` = VALUES(`requirement_text`),
  `is_mandatory` = VALUES(`is_mandatory`),
  `sort_order` = VALUES(`sort_order`);

-- Seed 9: announcements (ANNOUNCEMENTS)
INSERT INTO `announcements` (
  `id`, `published_date_text`, `published_at`, `category`, `title`,
  `summary`, `body_content`, `is_published`, `created_by_user_id`, `updated_by_user_id`
)
VALUES
  (
    1,
    '15 Mei 2026',
    '2026-05-15',
    'Jadwal',
    'Surat Edaran Jadwal Pelaksanaan Observasi Santri Baru',
    'Pemberitahuan kepada seluruh orang tua pendaftar bahwa sesi observasi tatap muka ramah anak dijadwalkan secara bertahap mulai pukul 08.30 WIB di ruang sentra RA Fithrah Insani.',
    'Assalamu''alaikum Warahmatullahi Wabarakatuh. Diberitahukan kepada seluruh orang tua/wali calon santri baru TA 2026/2027 bahwa sesi observasi ramah anak akan dilaksanakan secara bertahap mulai pukul 08.30 WIB di ruang sentra RA. Fithrah Insani. Mohon membawa bukti pendaftaran dan hadir 15 menit sebelum jadwal. (Konten simulasi demo)',
    1,
    1,
    1
  ),
  (
    2,
    '01 Mei 2026',
    '2026-05-01',
    'Informasi',
    'Petunjuk Teknis Penyerahan Berkas Fisik & Daftar Ulang',
    'Informasi resmi mengenai kelengkapan map berkas fisik yang diserahkan saat kegiatan pertemuan wali murid dan konfirmasi administrasi seragam santri.',
    'Assalamu''alaikum Warahmatullahi Wabarakatuh. Orang tua/wali santri yang telah dinyatakan Diterima dimohon menyiapkan satu map berisi salinan Akta Kelahiran, Kartu Keluarga, dan KTP orang tua/wali saat pelaksanaan daftar ulang di sekretariat PPDB. (Konten simulasi demo)',
    1,
    1,
    1
  ),
  (
    3,
    '20 April 2026',
    '2026-04-20',
    'PPDB',
    'Ketentuan Usia Masuk dan Alokasi Kuota Kelas RA Fithrah Insani',
    'Rincian alokasi kuota penerimaan tahun ajaran 2026/2027 untuk jenjang Kelompok Bermain (KB), RA-A, dan RA-B sesuai petunjuk teknis Kementerian Agama.',
    'Assalamu''alaikum Warahmatullahi Wabarakatuh. Alokasi kuota penerimaan demo TA 2026/2027 adalah: Kelompok Bermain (KB) usia 3–4 tahun sebanyak 20 santri, RA Kelompok A usia 4–5 tahun sebanyak 30 santri, dan RA Kelompok B usia 5–6 tahun sebanyak 30 santri. Ketentuan resmi menunggu pengumuman final sekolah. (Konten simulasi demo)',
    1,
    1,
    1
  )
ON DUPLICATE KEY UPDATE
  `published_date_text` = VALUES(`published_date_text`),
  `published_at` = VALUES(`published_at`),
  `category` = VALUES(`category`),
  `title` = VALUES(`title`),
  `summary` = VALUES(`summary`),
  `body_content` = VALUES(`body_content`),
  `is_published` = VALUES(`is_published`);

-- Seed 10: registration_counters
-- Nomor sampel tertinggi saat ini adalah RAFI-2026-00126, sehingga pendaftaran baru berikutnya RAFI-2026-00127
INSERT INTO `registration_counters` (`academic_year`, `prefix_code`, `last_number`)
VALUES ('2026/2027', 'RAFI-2026', 126)
ON DUPLICATE KEY UPDATE
  `last_number` = GREATEST(`last_number`, VALUES(`last_number`));

-- Seed 11: applicants (SAMPLE_APPLICANTS — seluruh data fiktif demo)
INSERT INTO `applicants` (
  `id`, `registration_no`, `student_name`, `nickname`, `nik`, `gender`,
  `birth_place`, `birth_date`, `program_class_id`, `program_name`,
  `father_name`, `mother_name`, `parent_name`, `parent_phone`, `parent_job`,
  `home_address`, `agree_terms`, `registration_date`, `applicant_status`,
  `status_note`, `verified_by_user_id`, `verified_at`
)
VALUES
  (
    1,
    'RAFI-2026-00124',
    'Ahmad Rayyan Al-Ghifari',
    'Rayyan',
    '3273012304190001',
    'Laki-laki',
    'Bandung',
    '2021-04-12',
    2,
    'RA Kelompok A',
    'Dedi Setiawan',
    '',
    'Dedi Setiawan',
    '0812-2345-6789',
    'Placeholder Demo',
    'Alamat simulasi demo — Antapani, Kota Bandung',
    1,
    '2026-03-05',
    'Diterima',
    'Selamat! Seluruh berkas administrasi dan observasi telah memenuhi syarat. Silakan mengunduh surat kelulusan dan melakukan daftar ulang.',
    1,
    '2026-03-10 10:30:00'
  ),
  (
    2,
    'RAFI-2026-00125',
    'Maryam Khairunnisa',
    'Maryam',
    '3273026708210002',
    'Perempuan',
    'Bandung',
    '2022-08-27',
    1,
    'Kelompok Bermain (KB)',
    'Farhan Hakim',
    '',
    'Farhan Hakim',
    '0857-1122-3344',
    'Placeholder Demo',
    'Alamat simulasi demo — Kota Bandung',
    1,
    '2026-03-12',
    'Diproses',
    'Berkas formulir telah diterima sekretariat. Saat ini panitia sedang melakukan verifikasi data administrasi awal.',
    2,
    '2026-03-13 09:00:00'
  ),
  (
    3,
    'RAFI-2026-00126',
    'Muhammad Zidan Pratama',
    'Zidan',
    '3273051402200003',
    'Laki-laki',
    'Cimahi',
    '2020-11-14',
    3,
    'RA Kelompok B',
    'Hendra Pratama',
    '',
    'Hendra Pratama',
    '0878-9900-1122',
    'Placeholder Demo',
    'Alamat simulasi demo — Kota Cimahi',
    1,
    '2026-03-15',
    'Perlu Perbaikan',
    'Hasil pemindaian (scan) Akta Kelahiran yang dilampirkan buram dan tidak terbaca jelas. Mohon serahkan salinan fisik atau kirim ulang ke sekretariat.',
    2,
    '2026-03-16 14:15:00'
  )
ON DUPLICATE KEY UPDATE
  `student_name` = VALUES(`student_name`),
  `nickname` = VALUES(`nickname`),
  `program_class_id` = VALUES(`program_class_id`),
  `program_name` = VALUES(`program_name`),
  `parent_name` = VALUES(`parent_name`),
  `parent_phone` = VALUES(`parent_phone`),
  `applicant_status` = VALUES(`applicant_status`),
  `status_note` = VALUES(`status_note`);

-- Seed 12: applicant_documents (Selaras dengan 3 dokumen terbaru)
INSERT INTO `applicant_documents` (
  `id`, `applicant_id`, `doc_type`, `doc_label`, `file_name`, `file_path`, `mime_type`, `file_size`,
  `verification_status`, `remarks`, `verified_by_user_id`, `verified_at`
)
VALUES
  -- RAFI-2026-00124 (Ahmad Rayyan Al-Ghifari)
  (1, 1, 'berkas_akta_kelahiran', 'Berkas Akta Kelahiran', 'akta_rayyan_demo.pdf', NULL, NULL, NULL, 'Lengkap & Terverifikasi', 'Dokumen demo lengkap dan terbaca jelas.', 1, '2026-03-10 10:15:00'),
  (2, 1, 'berkas_kk', 'Berkas Kartu Keluarga (KK)', 'kk_rayyan_demo.pdf', NULL, NULL, NULL, 'Lengkap & Terverifikasi', 'Dokumen demo sesuai data pendaftaran.', 1, '2026-03-10 10:20:00'),
  (3, 1, 'berkas_ktp_orang_tua', 'Berkas KTP Orang Tua', '', NULL, NULL, NULL, 'Sedang Ditinjau', 'Menunggu unggahan Berkas KTP Orang Tua.', NULL, NULL),

  -- RAFI-2026-00125 (Maryam Khairunnisa)
  (4, 2, 'berkas_akta_kelahiran', 'Berkas Akta Kelahiran', 'akta_maryam_demo.pdf', NULL, NULL, NULL, 'Sedang Ditinjau', NULL, NULL, NULL),
  (5, 2, 'berkas_kk', 'Berkas Kartu Keluarga (KK)', 'kk_maryam_demo.pdf', NULL, NULL, NULL, 'Sedang Ditinjau', NULL, NULL, NULL),
  (6, 2, 'berkas_ktp_orang_tua', 'Berkas KTP Orang Tua', '', NULL, NULL, NULL, 'Sedang Ditinjau', 'Menunggu unggahan Berkas KTP Orang Tua.', NULL, NULL),

  -- RAFI-2026-00126 (Muhammad Zidan Pratama)
  (7, 3, 'berkas_akta_kelahiran', 'Berkas Akta Kelahiran', 'akta_zidan_demo.pdf', NULL, NULL, NULL, 'Perlu Perbaikan (Buram)', 'Hasil pemindaian buram dan tidak terbaca jelas.', 2, '2026-03-16 14:10:00'),
  (8, 3, 'berkas_kk', 'Berkas Kartu Keluarga (KK)', 'kk_zidan_demo.pdf', NULL, NULL, NULL, 'Lengkap & Terverifikasi', 'Dokumen demo sesuai data pendaftaran.', 2, '2026-03-16 14:12:00'),
  (9, 3, 'berkas_ktp_orang_tua', 'Berkas KTP Orang Tua', '', NULL, NULL, NULL, 'Sedang Ditinjau', 'Menunggu unggahan Berkas KTP Orang Tua.', NULL, NULL)
ON DUPLICATE KEY UPDATE
  `doc_type` = VALUES(`doc_type`),
  `doc_label` = VALUES(`doc_label`),
  `file_name` = VALUES(`file_name`),
  `verification_status` = VALUES(`verification_status`),
  `remarks` = VALUES(`remarks`);

-- Seed 13: applicant_status_history (Riwayat Kronologis Sampel)
INSERT INTO `applicant_status_history` (
  `id`, `applicant_id`, `previous_status`, `new_status`, `change_note`,
  `changed_by_user_id`, `changed_by_name`, `changed_at`
)
VALUES
  (1, 1, NULL, 'Menunggu', 'Pendaftaran online demo diterima oleh sistem.', NULL, 'Sistem', '2026-03-05 09:12:00'),
  (2, 1, 'Menunggu', 'Diproses', 'Panitia mulai memverifikasi berkas administrasi.', 2, 'Panitia Penerimaan Santri', '2026-03-07 11:00:00'),
  (3, 1, 'Diproses', 'Diterima', 'Selamat! Seluruh berkas administrasi dan observasi telah memenuhi syarat. Silakan mengunduh surat kelulusan dan melakukan daftar ulang.', 1, 'Administrator PPDB', '2026-03-10 10:30:00'),

  (4, 2, NULL, 'Menunggu', 'Pendaftaran online demo diterima oleh sistem.', NULL, 'Sistem', '2026-03-12 08:45:00'),
  (5, 2, 'Menunggu', 'Diproses', 'Berkas formulir telah diterima sekretariat. Saat ini panitia sedang melakukan verifikasi data administrasi awal.', 2, 'Panitia Penerimaan Santri', '2026-03-13 09:00:00'),

  (6, 3, NULL, 'Menunggu', 'Pendaftaran online demo diterima oleh sistem.', NULL, 'Sistem', '2026-03-15 13:20:00'),
  (7, 3, 'Menunggu', 'Diproses', 'Panitia mulai meninjau kelengkapan berkas.', 2, 'Panitia Penerimaan Santri', '2026-03-16 09:30:00'),
  (8, 3, 'Diproses', 'Perlu Perbaikan', 'Hasil pemindaian (scan) Akta Kelahiran yang dilampirkan buram dan tidak terbaca jelas. Mohon serahkan salinan fisik atau kirim ulang ke sekretariat.', 2, 'Panitia Penerimaan Santri', '2026-03-16 14:15:00')
ON DUPLICATE KEY UPDATE
  `previous_status` = VALUES(`previous_status`),
  `new_status` = VALUES(`new_status`),
  `change_note` = VALUES(`change_note`);

-- Catatan: Tabel `whatsapp_logs` sengaja dibiarkan kosong pada seed awal agar tidak
-- ada klaim palsu bahwa pesan WhatsApp sungguhan telah terkirim.
