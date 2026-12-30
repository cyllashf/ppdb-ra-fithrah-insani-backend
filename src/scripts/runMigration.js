// src/scripts/runMigration.js
const env = require('../config/env');
const { pool, closePool } = require('../config/database');

async function columnExists(tableName, columnName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [env.db.name, tableName, columnName]
  );
  return Number(rows[0]?.cnt || 0) > 0;
}

async function runMigration() {
  console.log(`[MIGRATION] Memulai migrasi database ${env.db.name}...`);

  // 1. Tambah kolom penyimpanan file secara kondisional (idempotent)
  if (!(await columnExists('applicant_documents', 'file_path'))) {
    await pool.query(
      'ALTER TABLE `applicant_documents` ADD COLUMN `file_path` VARCHAR(500) NULL DEFAULT NULL AFTER `file_name`'
    );
    console.log('[MIGRATION] Kolom applicant_documents.file_path ditambahkan.');
  } else {
    console.log('[MIGRATION] Kolom applicant_documents.file_path sudah ada.');
  }

  if (!(await columnExists('applicant_documents', 'mime_type'))) {
    await pool.query(
      'ALTER TABLE `applicant_documents` ADD COLUMN `mime_type` VARCHAR(100) NULL DEFAULT NULL AFTER `file_path`'
    );
    console.log('[MIGRATION] Kolom applicant_documents.mime_type ditambahkan.');
  } else {
    console.log('[MIGRATION] Kolom applicant_documents.mime_type sudah ada.');
  }

  if (!(await columnExists('applicant_documents', 'file_size'))) {
    await pool.query(
      'ALTER TABLE `applicant_documents` ADD COLUMN `file_size` INT UNSIGNED NULL DEFAULT NULL AFTER `mime_type`'
    );
    console.log('[MIGRATION] Kolom applicant_documents.file_size ditambahkan.');
  } else {
    console.log('[MIGRATION] Kolom applicant_documents.file_size sudah ada.');
  }

  // 2. Perluas ENUM sementara agar konversi nilai aman
  await pool.query(`
    ALTER TABLE \`applicant_documents\`
      MODIFY COLUMN \`doc_type\` ENUM(
        'kk',
        'akta',
        'foto',
        'berkas_kk',
        'berkas_ktp_orang_tua',
        'berkas_akta_kelahiran'
      ) NOT NULL
  `);

  // 3. Migrasi data lama tanpa menghilangkan riwayat verifikasi
  const [kkRes] = await pool.query(`
    UPDATE \`applicant_documents\`
    SET \`doc_type\` = 'berkas_kk',
        \`doc_label\` = 'Berkas Kartu Keluarga (KK)'
    WHERE \`doc_type\` = 'kk'
  `);
  const [aktaRes] = await pool.query(`
    UPDATE \`applicant_documents\`
    SET \`doc_type\` = 'berkas_akta_kelahiran',
        \`doc_label\` = 'Berkas Akta Kelahiran'
    WHERE \`doc_type\` = 'akta'
  `);
  console.log(
    `[MIGRATION] Dokumen dimigrasi: kk->berkas_kk (${kkRes.affectedRows}), akta->berkas_akta_kelahiran (${aktaRes.affectedRows}).`
  );

  // 4. Hapus dokumen lama Pas Foto Santri (sudah dibackup sebelumnya)
  const [delFotoRes] = await pool.query(
    "DELETE FROM `applicant_documents` WHERE `doc_type` = 'foto'"
  );
  console.log(`[MIGRATION] Dokumen lama 'foto' dihapus: ${delFotoRes.affectedRows} baris.`);

  // 5. Tambahkan placeholder berkas_ktp_orang_tua untuk pendaftar lama yang belum memilikinya
  const [insKtpRes] = await pool.query(`
    INSERT INTO \`applicant_documents\` (
      \`applicant_id\`,
      \`doc_type\`,
      \`doc_label\`,
      \`file_name\`,
      \`file_path\`,
      \`mime_type\`,
      \`file_size\`,
      \`verification_status\`,
      \`remarks\`
    )
    SELECT
      a.\`id\`,
      'berkas_ktp_orang_tua',
      'Berkas KTP Orang Tua',
      '',
      NULL,
      NULL,
      NULL,
      'Sedang Ditinjau',
      'Menunggu unggahan Berkas KTP Orang Tua.'
    FROM \`applicants\` a
    LEFT JOIN \`applicant_documents\` d
      ON d.\`applicant_id\` = a.\`id\`
      AND d.\`doc_type\` = 'berkas_ktp_orang_tua'
    WHERE d.\`id\` IS NULL
  `);
  console.log(`[MIGRATION] Baris berkas_ktp_orang_tua ditambahkan untuk pendaftar lama: ${insKtpRes.affectedRows} baris.`);

  // 6. Persempit ENUM hanya ke 3 dokumen terbaru
  await pool.query(`
    ALTER TABLE \`applicant_documents\`
      MODIFY COLUMN \`doc_type\` ENUM(
        'berkas_kk',
        'berkas_ktp_orang_tua',
        'berkas_akta_kelahiran'
      ) NOT NULL
  `);
  console.log('[MIGRATION] ENUM applicant_documents.doc_type diperbarui menjadi (berkas_kk, berkas_ktp_orang_tua, berkas_akta_kelahiran).');

  // 7. Perbarui teks konten publik/hero yang masih merujuk ke /status dan Pas Foto
  const [heroRes] = await pool.query(`
    UPDATE \`institution_profiles\`
    SET \`hero_secondary_text\` = 'Lihat Pengumuman',
        \`hero_secondary_link\` = '/announcements'
    WHERE \`id\` = 1 AND \`hero_secondary_link\` = '/status'
  `);
  const [cardRes] = await pool.query(`
    UPDATE \`info_cards\`
    SET \`card_content\` = 'Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.'
    WHERE \`id\` = 2 AND \`card_content\` LIKE '%Pas Foto%'
  `);
  const [step2Res] = await pool.query(`
    UPDATE \`registration_steps\`
    SET \`step_description\` = 'Panitia memverifikasi kelengkapan berkas Kartu Keluarga (KK), KTP Orang Tua, dan Akta Kelahiran.'
    WHERE \`id\` = 2 AND \`step_description\` LIKE '%foto%'
  `);
  const [step4Res] = await pool.query(`
    UPDATE \`registration_steps\`
    SET \`step_description\` = 'Pengumuman hasil seleksi resmi dan konfirmasi daftar ulang bersama panitia PPDB.'
    WHERE \`id\` = 4 AND \`step_description\` LIKE '%online%'
  `);
  const [reqRes] = await pool.query(`
    UPDATE \`ppdb_requirements\`
    SET \`is_active\` = 0
    WHERE \`requirement_text\` LIKE '%Pas foto%'
  `);
  const [annRes] = await pool.query(`
    UPDATE \`announcements\`
    SET \`body_content\` = REPLACE(
      \`body_content\`,
      ', serta pas foto berwarna ukuran 3x4 (2 lembar)',
      ''
    )
    WHERE \`body_content\` LIKE '%pas foto%'
  `);
  console.log(
    `[MIGRATION] Konten diperbarui: hero=${heroRes.affectedRows}, infoCard=${cardRes.affectedRows}, step2=${step2Res.affectedRows}, step4=${step4Res.affectedRows}, reqDisabled=${reqRes.affectedRows}, ann=${annRes.affectedRows}.`
  );

  // 8. Verifikasi akhir
  const [summary] = await pool.query(
    'SELECT doc_type, COUNT(*) AS total FROM `applicant_documents` GROUP BY doc_type ORDER BY doc_type'
  );
  const [[appCount]] = await pool.query('SELECT COUNT(*) AS total FROM `applicants`');
  const [[histCount]] = await pool.query('SELECT COUNT(*) AS total FROM `applicant_status_history`');
  console.log('[MIGRATION] Verifikasi jumlah applicants:', appCount.total);
  console.log('[MIGRATION] Verifikasi jumlah applicant_status_history:', histCount.total);
  console.log('[MIGRATION] Verifikasi distribusi applicant_documents:', summary);
  console.log('[MIGRATION] Migrasi selesai dengan sukses.');
}

runMigration()
  .catch((err) => {
    console.error('[MIGRATION] Migrasi gagal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
