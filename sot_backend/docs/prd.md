# PRD Backend — Sistem Informasi PPDB RA. Fithrah Insani

**Status:** Draft untuk persetujuan pemilik proyek  
**Versi:** 1.0  
**Referensi Frontend:** `docs/PRD.md`, `src/data/dummyData.js`, `src/services/ppdbApi.js`, `PPDB_RA_Fithrah_Insani.postman_collection.json`  
**Stack Backend:** Node.js (v18+), Express.js, MySQL 8.0+ (`mysql2/promise` murni tanpa ORM), JWT, `bcryptjs`

---

## 1. Product Vision
Menyediakan layanan REST API yang aman, modular, terstruktur, dan mudah dipelihara sebagai tulang punggung **Sistem Informasi PPDB RA. Fithrah Insani**. Backend ini menggantikan ketergantungan pada data statis/dummy lokal di frontend dengan sumber data MySQL 8+ yang konsisten, mendukung proses pendaftaran atomik, verifikasi berkas & status berjenjang, manajemen konten & kuota dinamis, pelaporan CSV, serta integrasi opsional notifikasi WhatsApp melalui Fonnte.

---

## 2. Problem Statement
Pada fase prototipe awal frontend (`docs/PRD.md`), seluruh data PPDB dan contoh pendaftar berada di `src/data/dummyData.js` sehingga:
- Pendaftaran baru tidak tersimpan lintas sesi maupun perangkat.
- Nomor pendaftaran belum dijamin unik secara transaksional (rawan duplikasi / race condition).
- Panitia dan admin belum memiliki endpoint autentikasi, otorisasi peran (RBAC), histori perubahan status, maupun verifikasi per-dokumen yang dapat diaudit.
- Perubahan profil sekolah, jadwal, kuota kelas, dan pengumuman masih memerlukan perubahan kode frontend.
- Ekspor laporan CSV terfilter dan notifikasi WhatsApp ke wali santri belum tersedia di sisi server.

---

## 3. Goals & Non-Goals

### Goals (Termasuk dalam Scope Backend v1)
1. Menyediakan seluruh endpoint REST API `/api/v1/*` yang 100% selaras dengan `src/services/ppdbApi.js`, halaman React aktif, dan `PPDB_RA_Fithrah_Insani.postman_collection.json`.
2. Mengelola skema database MySQL 8+ yang ternormalisasi dan idempotent melalui `sot_backend/database/demoData.sql`.
3. Menjamin integritas pendaftaran santri baru secara atomik dengan transaksi SQL (`SELECT ... FOR UPDATE` pada generator nomor pendaftaran, validasi unik NIK, insert dokumen & histori awal).
4. Menerapkan autentikasi Bearer JWT dan otorisasi berbasis peran (`admin` vs `panitia`).
5. Menyediakan statistik dashboard, filter/pencarian/paginasi pendaftar, audit histori perubahan status, dan ekspor CSV UTF-8 BOM.
6. Menyediakan manajemen pengumuman, master data lembaga, program kelas/kuota, jadwal, dan pengaturan PPDB (`registration_open`, dll.).
7. Menyediakan gateway notifikasi WhatsApp Fonnte dari sisi server agar API token tidak terekspos ke browser (dengan graceful fallback bila token belum dikonfigurasi).

### Non-Goals (Di Luar Scope Backend v1)
1. **Upload file biner ke object storage/server** — frontend saat ini hanya mengirim metadata nama berkas (`kkFile`, `aktaFile`, `fotoFile`). Binary multipart upload ke S3/local storage tidak termasuk v1.
2. **Pembayaran online / payment gateway** dan akuntansi SPP.
3. **OAuth / SSO / refresh token rotation / multi-tenant** — autentikasi v1 menggunakan JWT stateless sederhana dengan masa berlaku terbatas.
4. **ORM (Prisma, Sequelize, TypeORM, Knex)** — dilarang keras sesuai kontrak `sot_backend/agent.md`.
5. **Email gateway / SMS gateway / Push Notification / Analytics pihak ketiga**.
6. **Data pribadi nyata** — seluruh seed demo wajib berupa data fiktif.

---

## 4. Target Consumer / Actor

| Aktor | Deskripsi | Hak Akses Utama |
|---|---|---|
| **Frontend Publik (Calon Wali Santri)** | Aplikasi React publik (tanpa login) | Membaca konten beranda, profil, program, jadwal, syarat, pengumuman terbit; mengirim formulir pendaftaran; mengecek status pendaftaran berdasarkan nomor pendaftaran atau nama. |
| **Petugas Panitia (`panitia`)** | Staf panitia seleksi dengan Bearer JWT | Login/logout/cek profil; melihat summary dashboard & daftar pendaftar; verifikasi status pendaftar & dokumen; melihat histori; ekspor CSV; membuat/mengubah pengumuman; mengirim notifikasi WhatsApp Fonnte. |
| **Administrator (`admin`)** | Pengelola utama PPDB dengan Bearer JWT | Seluruh hak akses `panitia`, ditambah hak eksklusif: menghapus data pendaftar, menghapus pengumuman, memperbarui profil lembaga & hero, mengubah kuota/rasio program kelas, mengubah jadwal tahapan, dan mengubah pengaturan PPDB (`ppdb_settings`). |
| **Sistem / Operator Teknis** | Monitoring kesehatan & maintenance | Memanggil `GET /api/v1/health` dan menjalankan skrip seed awal. |

---

## 5. Database Schema Overview

Seluruh tabel didefinisikan pada [`sot_backend/database/demoData.sql`](../database/demoData.sql) menggunakan `ENGINE=InnoDB`, `utf8mb4_unicode_ci`, tanpa reserved keywords SQL sebagai nama kolom:

| No | Tabel | Jenis | Sumber / Fungsi Utama |
|---|---|---|---|
| 1 | `users` | Operasional (Auth) | Akun petugas `admin` dan `panitia` dengan hash `bcryptjs`. |
| 2 | `institution_profiles` | Master (Singleton) | Profil lembaga (`INSTITUTION`) dan konten hero (`HERO`) dari `dummyData.js`. |
| 3 | `ppdb_settings` | Operasional (Config) | Pengaturan key-value dinamis (`registration_open`, `academic_year_active`, `registration_prefix`, dll.). |
| 4 | `info_cards` | Konten Publik | 3 kartu informasi utama beranda (`INFO_CARDS`) lengkap dengan `theme_variant` & `badge_label`. |
| 5 | `registration_steps` | Konten Publik | 4 langkah alur pendaftaran (`STEPS`). |
| 6 | `program_classes` | Master | Jenjang KB, RA Kelompok A, RA Kelompok B (`CLASSES`) beserta `quota_capacity` numerik. |
| 7 | `ppdb_schedules` | Konten / Master | Jadwal tahapan PPDB (`SCHEDULE_TABLE`). |
| 8 | `ppdb_requirements` | Konten Publik | Daftar persyaratan administrasi (`REQUIREMENTS`) dengan flag `is_mandatory`. |
| 9 | `announcements` | Konten / Operasional | Pengumuman & surat edaran resmi (`ANNOUNCEMENTS`) dengan dukungan draft/publish (`is_published`). |
| 10 | `registration_counters` | Operasional | Penghitung atomik untuk nomor pendaftaran berurutan (`RAFI-2026-00127`, dst.). |
| 11 | `applicants` | Transaksi Inti | Data calon peserta didik, orang tua/wali, alamat, dan status seleksi (`SAMPLE_APPLICANTS` + field `Registration.jsx`). |
| 12 | `applicant_documents` | Transaksi | Metadata & status verifikasi 3 dokumen (`kk`, `akta`, `foto`) per pendaftar. |
| 13 | `applicant_status_history` | Audit Trail | Riwayat kronologis perubahan status setiap pendaftar lengkap dengan aktor dan catatan. |
| 14 | `whatsapp_logs` | Audit Gateway | Catatan pengiriman pesan WhatsApp melalui gateway Fonnte (`pending`/`sent`/`failed`). |

> **Catatan Status Pendaftar:** Nilai kanonis enum pada kolom `applicants.applicant_status` adalah `'Menunggu'`, `'Diproses'`, `'Perlu Perbaikan'`, `'Diterima'`, dan `'Ditolak'` (selaras dengan `AdminDashboard.jsx` dan `stats.rejectedCount`). Frontend `Status.jsx` juga menangani sinonim tampilan `'Tidak Diterima'`.

> **Catatan Placeholder Demo:** Seluruh data `institution_profiles`, `applicants`, `announcements`, dan `ppdb_schedules` adalah data fiktif/simulasi sampai sekolah mengonfirmasi data resmi. Hash password pada `users` di `demoData.sql` sengaja berupa placeholder non-aktif (`is_active = 0`) dan wajib diisi hash valid melalui skrip seed `bcryptjs` pada Phase 2.

---

## 6. Functional Requirements (FR)

| ID | Modul | Deskripsi Kebutuhan | Aktor |
|---|---|---|---|
| **FR-01** | System Health | Endpoint `GET /api/v1/health` memeriksa konektivitas MySQL pool (`SELECT 1`) dan mengembalikan status server, database, uptime, serta timestamp dalam format envelope standar. | Publik / Sistem |
| **FR-02** | Autentikasi | `POST /api/v1/auth/login` memvalidasi username & password dengan `bcryptjs.compare`, memeriksa `is_active = 1`, memperbarui `last_login_at`, dan menerbitkan JWT Bearer berisi `{ sub, username, fullName, role }`. | Admin, Panitia |
| **FR-03** | Profil & Logout | `GET /api/v1/auth/me` mengembalikan profil user aktif dari token JWT terverifikasi; `POST /api/v1/auth/logout` mengonfirmasi logout agar client menghapus token lokal. | Admin, Panitia |
| **FR-04** | Konten Publik | Menyediakan endpoint teragregasi `GET /api/v1/public/home` serta endpoint terpisah `/public/institution` (beserta `settings`), `/public/programs`, `/public/schedules`, dan `/public/requirements`. | Publik |
| **FR-05** | Pengumuman Publik | `GET /api/v1/announcements` mendukung filter opsional `?category=Jadwal|Informasi|PPDB` dan hanya menampilkan `is_published = 1` untuk akses publik; `GET /api/v1/announcements/:id` menampilkan isi lengkap surat edaran. | Publik |
| **FR-06** | Manajemen Pengumuman | `POST /api/v1/admin/announcements` dan `PATCH /api/v1/admin/announcements/:id` dapat diakses `admin` & `panitia`; `DELETE /api/v1/admin/announcements/:id` khusus `admin`. | Admin, Panitia (delete: Admin) |
| **FR-07** | Pendaftaran Baru Atomik | `POST /api/v1/registrations` memvalidasi `registration_open = true`, memvalidasi input wajib (NIK 16 digit, format HP Indonesia, minimal salah satu nama orang tua, `agreeTerms = true`), menolak NIK duplikat (`409 DUPLICATE_NIK`), lalu di dalam transaksi SQL: mengunci `registration_counters` (`FOR UPDATE`), menerbitkan `RAFI-2026-XXXXX`, menyimpan `applicants`, 3 baris `applicant_documents` (`kk`, `akta`, `foto`), serta 1 entri awal `applicant_status_history`. | Publik |
| **FR-08** | Cek Status Pendaftaran | `GET /api/v1/registrations/status?keyword=` mencari pendaftar berdasarkan nomor pendaftaran eksak (prioritas) atau nama lengkap siswa, mengembalikan status seleksi, catatan panitia, dan status 3 dokumen; bila tidak ditemukan mengembalikan `404` dengan `meta.errorCode = 'APPLICANT_NOT_FOUND'`. | Publik |
| **FR-09** | Statistik Dashboard | `GET /api/v1/admin/dashboard/summary` mengembalikan ringkasan jumlah pendaftar (`totalCount`, `waitingCount` untuk `Menunggu`+`Diproses`, `repairCount`, `acceptedCount`, `rejectedCount`) dan `programBreakdown` per kelas (kapasitas kuota, jumlah pendaftar, diterima, sisa kuota). | Admin, Panitia |
| **FR-10** | Daftar & Detail Pendaftar | `GET /api/v1/admin/applicants` mendukung filter `status` (`Semua`, `Menunggu` = Menunggu+Diproses, atau nilai eksak), `program` (`Semua`, kode `KB`/`RA-A`/`RA-B`, atau nama lengkap), `search` (nomor/nama/wali/HP/NIK), dan paginasi (`page`, `limit`). `GET /api/v1/admin/applicants/:id` menerima `registration_no` maupun numeric `id` dan menyertakan detail dokumen. | Admin, Panitia |
| **FR-11** | Verifikasi Status & Audit | `PATCH /api/v1/admin/applicants/:id/status` memperbarui `applicant_status`, `status_note`, `verified_by_user_id`, dan `verified_at` sekaligus mencatat baris baru di `applicant_status_history` dalam satu transaksi SQL. | Admin, Panitia |
| **FR-12** | Verifikasi Per-Dokumen | `PATCH /api/v1/admin/applicants/:id/documents/:docType` (`docType` ∈ `{kk, akta, foto}`) memperbarui `verification_status` dan `remarks` dokumen terkait beserta aktor verifikator. | Admin, Panitia |
| **FR-13** | Histori Status | `GET /api/v1/admin/applicants/:id/history` mengembalikan daftar kronologis perubahan status pendaftar dari `applicant_status_history`. | Admin, Panitia |
| **FR-14** | Hapus Pendaftar | `DELETE /api/v1/admin/applicants/:id` khusus role `admin`; menghapus pendaftar secara permanen beserta relasi `applicant_documents` dan `applicant_status_history` (`ON DELETE CASCADE`). | Admin Only |
| **FR-15** | Ekspor Laporan CSV | `GET /api/v1/admin/reports/applicants/export` menghasilkan file `.csv` UTF-8 dengan BOM (`\uFEFF`) sesuai filter `status`, `program`, `search`, dengan header `Content-Disposition: attachment` dan sanitasi formula injection (`=`, `+`, `-`, `@`). | Admin, Panitia |
| **FR-16** | Master Data & Pengaturan | Endpoint khusus `admin`: `PUT /api/v1/admin/institution`, `PATCH /api/v1/admin/programs/:id`, `PUT /api/v1/admin/schedules/:id`, dan `PUT /api/v1/admin/settings/:key`. Perubahan langsung tercermin pada endpoint publik. | Admin Only |
| **FR-17** | WhatsApp Gateway (Fonnte) | `GET /api/v1/admin/whatsapp/device` mengecek koneksi & kuota perangkat Fonnte; `POST /api/v1/admin/whatsapp/send` mengirim pesan kustom; `POST /api/v1/admin/applicants/:id/notify-whatsapp` mengirim notifikasi status (menggunakan template otomatis bila `message` kosong). Seluruh pengiriman dicatat ke `whatsapp_logs`. Token `FONNTE_TOKEN` hanya dibaca dari `.env` server. | Admin, Panitia |

---

## 7. Non-Functional Requirements (NFR)

1. **Keamanan Query (Zero SQL Injection):**
   - Seluruh query database WAJIB menggunakan *parameterized query / prepared statements* (`pool.execute(sql, params)` atau `connection.execute(sql, params)`).
   - **DILARANG** melakukan string concatenation atau template literal untuk menyisipkan input pengguna ke dalam SQL.
   - Sorting/filter dinamis wajib melalui *whitelist* eksplisit.
2. **Transaksi & Konsistensi Data:**
   - Operasi multi-tabel (`POST /registrations`, `PATCH /admin/applicants/:id/status`) wajib dibungkus helper `withTransaction(async (conn) => ...)` dengan `COMMIT` dan `ROLLBACK` otomatis pada error.
   - Nomor pendaftaran dihasilkan menggunakan baris terkunci (`SELECT ... FOR UPDATE`) di `registration_counters`.
3. **Autentikasi, Otorisasi & Security Headers:**
   - Password disimpan menggunakan `bcryptjs` (salt round ≥ 10). Jangan pernah mengembalikan `password_hash` di respons API.
   - Gunakan `helmet()`, konfigurasi `cors()` sesuai `CORS_ORIGIN` di `.env`, validasi input ketat sebelum menyentuh repository, dan secret JWT dari environment (`JWT_SECRET`).
   - Middleware RBAC (`authorizeRoles('admin')`) wajib memblokir akses `panitia` ke endpoint khusus admin dengan HTTP `403 FORBIDDEN`.
4. **Format Respons Seragam:**
   - Seluruh endpoint JSON (sukses maupun error) menggunakan envelope:
     `{ success: boolean, message: string, data: any, meta: object | null }`.
   - Pengecualian hanya untuk endpoint unduhan biner (`GET /api/v1/admin/reports/applicants/export` yang mengembalikan `text/csv`).
5. **Centralized Error Handling:**
   - Gunakan class operasional `AppError(message, statusCode, errorCode, errors)` dan wrapper `asyncHandler`.
   - Jangan pernah membocorkan stack trace, kredensial DB, atau detail internal SQL ke klien pada `NODE_ENV=production`.
   - Tangani error spesifik MySQL (`ER_DUP_ENTRY` → `409`, `ER_BAD_FIELD_ERROR`/`ER_NO_REFERENCED_ROW_2` → `400/404`, koneksi terputus → `503`).
6. **CSV Formula Injection Protection:**
   - Setiap sel CSV yang diawali `=`, `+`, `-`, `@`, tab, atau carriage return wajib dinetralkan (misalnya prefiks `'`) sebelum di-quote.
7. **Integrasi Pihak Ketiga Opsional (Fonnte):**
   - Jika `FONNTE_TOKEN` kosong/belum diatur, endpoint WhatsApp mengembalikan error operasional `503 WHATSAPP_NOT_CONFIGURED` secara jelas (bukan crash atau pura-pura berhasil).
8. **Privasi & Data Demo:**
   - Jangan mencantumkan data pribadi nyata pada seed, contoh dokumen, maupun log.
   - Hindari mencetak `nik` atau `parent_phone` penuh pada log server (`console.log`/`error`).
9. **Observability & Graceful Shutdown:**
   - Validasi `.env` saat startup, jalankan tes koneksi DB saat boot, dan tutup pool MySQL secara rapi saat menerima `SIGINT`/`SIGTERM`.
