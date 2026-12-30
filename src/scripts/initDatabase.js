// src/scripts/initDatabase.js
// Inisialisasi database production. Aman dijalankan setiap kali server start:
//  - hanya membuat tabel yang belum ada (tidak ada DROP / ALTER / UPDATE),
//  - mengisi konten awal hanya ke tabel yang masih kosong,
//  - membuat akun petugas hanya bila username belum ada (password tidak pernah ditimpa),
//  - tidak pernah mengisi data pendaftar contoh.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const SCHEMA_FILE = path.resolve(__dirname, '../../sot_backend/database/demoData.sql');

// Konten sama dengan yang tampil di website (src/data/dummyData.js pada frontend).
const CONTENT = {
  institution_profiles: [{
    id: 1,
    institution_name: 'RA Fithrah Insani',
    full_name: 'RA Fithrah Insani',
    ministry: 'Kementerian Agama Republik Indonesia',
    npsn: '69733307',
    accreditation: 'Terakreditasi A',
    academic_year: '2027',
    active_period: '15 November – 15 Desember 2027',
    address: 'Jl. Raya Ciapus No.171, Kota Batu, Kec. Ciomas, Kabupaten Bogor, Jawa Barat 16610',
    phone: '085710035221',
    email: 'rafithrahinsani@gmail.com',
    service_hours: 'Senin - Kamis, 08.00 - 13.00',
    headmaster: 'Dra. Hj. Siti Khadijah, M.Pd.',
    hero_title: 'Penerimaan Peserta Didik Baru',
    hero_subtitle: 'Tahun 2027 • RA Fithrah Insani',
    hero_description: 'Selamat datang di portal resmi Sistem Informasi PPDB RA Fithrah Insani. Kami menyelenggarakan pendidikan anak usia dini berbasis nilai-nilai fitrah Islami, pembiasaan adab, dan kurikulum ramah anak yang terpercaya.',
    hero_image_url: '/hero-school.jpg',
    hero_cta_text: 'Formulir Pendaftaran',
    hero_cta_link: '/registration',
    hero_secondary_text: 'Lihat Pengumuman',
    hero_secondary_link: '/announcements',
  }],
  ppdb_settings: [
    { setting_key: 'registration_open', setting_value: 'true', value_type: 'boolean' },
    { setting_key: 'academic_year_active', setting_value: '2027/2028', value_type: 'string' },
    { setting_key: 'registration_prefix', setting_value: 'RAFI-2027', value_type: 'string' },
  ],
  info_cards: [
    { icon_key: 'calendar', card_title: 'Jadwal Pendaftaran', card_content: 'Pendaftaran dibuka 15 November – 15 Desember 2027.', theme_variant: 'green', sort_order: 1 },
    { icon_key: 'clipboard', card_title: 'Persyaratan Berkas', card_content: 'Fotokopi Kartu Keluarga (KK), Fotokopi KTP orang tua, dan Akta kelahiran.', theme_variant: 'yellow', sort_order: 2 },
    { icon_key: 'school', card_title: 'Profil & Akreditasi', card_content: 'Terakreditasi A, guru bersertifikasi PAUD, fasilitas sentra bermain ramah anak.', theme_variant: 'pink', sort_order: 3 },
  ],
  registration_steps: [
    { step_number: 1, step_label: 'Daftar Online', step_description: 'Calon peserta didik melakukan pendaftaran secara online melalui website.', sort_order: 1 },
    { step_number: 2, step_label: 'Pemeriksaan Dokumen oleh Admin', step_description: 'Admin melakukan pemeriksaan terhadap dokumen dan persyaratan yang telah dikirimkan oleh pendaftar.', sort_order: 2 },
    { step_number: 3, step_label: 'Pengumuman Masuk Sekolah', step_description: 'Calon peserta didik mendapatkan informasi hasil pendaftaran atau pengumuman masuk sekolah.', sort_order: 3 },
  ],
  // program_name dipakai frontend sebagai nilai pilihan jenjang (apiValue).
  program_classes: [
    { program_code: 'KB', program_name: 'Kelompok Bermain (KB)', age_range: 'Usia 3 – 4 Tahun', teacher_ratio: '1 Guru : 7 Murid', curriculum_focus: 'Stimulasi sensori-motorik, sosialisasi mandiri, toilet training, dan pengenalan adab harian.', quota_label: '20 Santri', quota_capacity: 20, sort_order: 1 },
    { program_code: 'RA-A', program_name: 'RA Kelompok A', age_range: 'Usia 4 – 5 Tahun', teacher_ratio: '1 Guru : 8 Murid', curriculum_focus: 'Pengembangan pra-keaksaraan, kemandirian, dan bersosialisasi.', quota_label: '30 Santri', quota_capacity: 30, sort_order: 2 },
    { program_code: 'RA-B', program_name: 'RA Kelompok B', age_range: 'Usia 5 – 6 Tahun', teacher_ratio: '1 Guru : 10 Murid', curriculum_focus: 'Kelancaran membaca Iqro, pembelajaran tentang ibadah, dan pengembangan kemandirian.', quota_label: '30 Santri', quota_capacity: 30, sort_order: 3 },
  ],
  ppdb_schedules: [
    { stage_title: 'Pendaftaran', date_label: '15 November – 15 Desember 2027', status_label: 'Agenda Utama', sort_order: 1 },
  ],
  ppdb_requirements: [
    { requirement_text: 'Fotokopi Kartu Keluarga (KK).', sort_order: 1 },
    { requirement_text: 'Fotokopi KTP orang tua.', sort_order: 2 },
    { requirement_text: 'Akta kelahiran.', sort_order: 3 },
  ],
  announcements: [
    { published_date_text: '01 November 2027', published_at: '2027-11-01', category: 'Informasi', title: 'Petunjuk Teknis Penyerahan Berkas Fisik & Daftar Ulang', summary: 'Informasi resmi mengenai kelengkapan map berkas fisik yang diserahkan saat kegiatan pertemuan wali murid dan konfirmasi administrasi seragam calon peserta didik.' },
    { published_date_text: '20 Oktober 2027', published_at: '2027-10-20', category: 'PPDB', title: 'Ketentuan Usia Masuk dan Alokasi Kuota Kelas RA Fithrah Insani', summary: 'Rincian ketentuan penerimaan tahun 2027 untuk jenjang Play Group (PG), Kelas A, dan Kelas B sesuai petunjuk teknis Kementerian Agama.' },
  ],
};

const ACCOUNTS = [
  { username: 'admin', fullName: 'Administrator PPDB', role: 'admin', passwordVar: 'SEED_ADMIN_PASSWORD' },
  { username: 'panitia', fullName: 'Panitia Penerimaan Santri', role: 'panitia', passwordVar: 'SEED_PANITIA_PASSWORD' },
];

function readSchemaStatements() {
  const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
  return sql.match(/^CREATE TABLE IF NOT EXISTS[\s\S]*?;\s*$/gm) || [];
}

async function connectWithRetry(attempts = 15) {
  for (let i = 1; ; i += 1) {
    try {
      return await mysql.createConnection({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.name,
        charset: 'utf8mb4',
        connectTimeout: 5000,
        // Wajib untuk MySQL 8+/9 (caching_sha2_password) tanpa TLS. Database hanya
        // diakses lewat jaringan privat.
        allowPublicKeyRetrieval: true,
      });
    } catch (err) {
      if (i >= attempts) throw err;
      console.log(`[DB-INIT] Database belum siap (${err.code}), mencoba lagi...`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

async function main() {
  const conn = await connectWithRetry();
  try {
    for (const statement of readSchemaStatements()) {
      await conn.query(statement);
    }

    for (const [table, rows] of Object.entries(CONTENT)) {
      const [[{ total }]] = await conn.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
      if (Number(total) > 0) continue;
      for (const row of rows) {
        await conn.query(`INSERT INTO \`${table}\` SET ?`, [row]);
      }
      console.log(`[DB-INIT] Konten awal '${table}' diisi (${rows.length} baris).`);
    }

    for (const account of ACCOUNTS) {
      const [existing] = await conn.execute('SELECT id FROM users WHERE username = ?', [account.username]);
      if (existing.length > 0) continue;
      const password = process.env[account.passwordVar];
      if (!password || password.length < 8) {
        console.warn(`[DB-INIT] Akun '${account.username}' belum dibuat: isi ${account.passwordVar} (minimal 8 karakter).`);
        continue;
      }
      await conn.execute(
        'INSERT INTO users (username, password_hash, full_name, user_role, is_active) VALUES (?, ?, ?, ?, 1)',
        [account.username, await bcrypt.hash(password, 10), account.fullName, account.role]
      );
      console.log(`[DB-INIT] Akun '${account.username}' dibuat.`);
    }

    console.log('[DB-INIT] Selesai.');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('[DB-INIT] Gagal:', err.message);
  process.exit(1);
});
