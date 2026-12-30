-- ============================================================================
-- Migration: 20261230_01_update_documents_and_remove_status.sql
-- Deskripsi:
--   1. Menambahkan kolom metadata penyimpanan file pada `applicant_documents`:
--      - file_path (VARCHAR(500))
--      - mime_type (VARCHAR(100))
--      - file_size (INT UNSIGNED)
--   2. Menyelaraskan identitas `doc_type` menjadi:
--      - berkas_kk (Berkas Kartu Keluarga (KK))
--      - berkas_ktp_orang_tua (Berkas KTP Orang Tua)
--      - berkas_akta_kelahiran (Berkas Akta Kelahiran)
--   3. Menghapus data dokumen lama `foto` (Pas Foto Santri) dari `applicant_documents`.
--   4. Menambahkan baris `berkas_ktp_orang_tua` untuk pendaftar lama agar detail
--      admin tetap konsisten menampilkan 3 dokumen terbaru tanpa error.
--   5. Memperbarui teks konten publik/hero yang masih merujuk ke /status dan Pas Foto.
-- CATATAN:
--   - Jalankan backup database terlebih dahulu (`node src/scripts/backupDatabase.js`).
--   - Tidak menghapus tabel `applicants`, `applicant_status_history`, atau data peserta didik.
--   - Script dijalankan secara aman dan idempotent via `node src/scripts/runMigration.js`.
-- ============================================================================

-- 1. Pastikan kolom penyimpanan file tersedia (dijalankan kondisional oleh runner)
-- ALTER TABLE `applicant_documents` ADD COLUMN `file_path` VARCHAR(500) NULL DEFAULT NULL AFTER `file_name`;
-- ALTER TABLE `applicant_documents` ADD COLUMN `mime_type` VARCHAR(100) NULL DEFAULT NULL AFTER `file_path`;
-- ALTER TABLE `applicant_documents` ADD COLUMN `file_size` INT UNSIGNED NULL DEFAULT NULL AFTER `mime_type`;

-- 2. Perluas ENUM sementara agar migrasi nilai lama ke baru aman tanpa kehilangan data
ALTER TABLE `applicant_documents`
  MODIFY COLUMN `doc_type` ENUM(
    'kk',
    'akta',
    'foto',
    'berkas_kk',
    'berkas_ktp_orang_tua',
    'berkas_akta_kelahiran'
  ) NOT NULL;

-- 3. Migrasikan dokumen lama tanpa menghapus riwayat verifikasi
UPDATE `applicant_documents`
  SET `doc_type` = 'berkas_kk',
      `doc_label` = 'Berkas Kartu Keluarga (KK)'
  WHERE `doc_type` = 'kk';

UPDATE `applicant_documents`
  SET `doc_type` = 'berkas_akta_kelahiran',
      `doc_label` = 'Berkas Akta Kelahiran'
  WHERE `doc_type` = 'akta';

-- 4. Hapus dokumen lama Pas Foto Santri
DELETE FROM `applicant_documents`
  WHERE `doc_type` = 'foto';

-- 5. Tambahkan placeholder Berkas KTP Orang Tua bagi pendaftar lama yang belum memilikinya
INSERT INTO `applicant_documents` (
  `applicant_id`,
  `doc_type`,
  `doc_label`,
  `file_name`,
  `file_path`,
  `mime_type`,
  `file_size`,
  `verification_status`,
  `remarks`
)
SELECT
  a.`id`,
  'berkas_ktp_orang_tua',
  'Berkas KTP Orang Tua',
  '',
  NULL,
  NULL,
  NULL,
  'Sedang Ditinjau',
  'Menunggu unggahan Berkas KTP Orang Tua.'
FROM `applicants` a
LEFT JOIN `applicant_documents` d
  ON d.`applicant_id` = a.`id`
  AND d.`doc_type` = 'berkas_ktp_orang_tua'
WHERE d.`id` IS NULL;

-- 6. Persempit ENUM hanya ke 3 jenis dokumen resmi terbaru
ALTER TABLE `applicant_documents`
  MODIFY COLUMN `doc_type` ENUM(
    'berkas_kk',
    'berkas_ktp_orang_tua',
    'berkas_akta_kelahiran'
  ) NOT NULL;

-- 7. Perbarui teks hero & konten yang masih menyebut /status atau Pas Foto
UPDATE `institution_profiles`
  SET `hero_secondary_text` = 'Lihat Pengumuman',
      `hero_secondary_link` = '/announcements'
  WHERE `id` = 1 AND `hero_secondary_link` = '/status';

UPDATE `info_cards`
  SET `card_content` = 'Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.'
  WHERE `id` = 2 AND `card_content` LIKE '%Pas Foto%';

UPDATE `registration_steps`
  SET `step_description` = 'Panitia memverifikasi kelengkapan berkas Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.'
  WHERE `id` = 2 AND `step_description` LIKE '%foto%';

UPDATE `registration_steps`
  SET `step_description` = 'Pengumuman hasil seleksi resmi dan konfirmasi daftar ulang bersama panitia PPDB.'
  WHERE `id` = 4 AND `step_description` LIKE '%online%';

UPDATE `ppdb_requirements`
  SET `is_active` = 0
  WHERE `requirement_text` LIKE '%Pas foto%';

UPDATE `announcements`
  SET `body_content` = REPLACE(
    `body_content`,
    ', serta pas foto berwarna ukuran 3x4 (2 lembar)',
    ''
  )
  WHERE `body_content` LIKE '%pas foto%';
