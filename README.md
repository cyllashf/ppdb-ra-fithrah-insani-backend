# Backend REST API — PPDB RA. Fithrah Insani

Backend REST API modular berbasis **Node.js + Express.js + MySQL 8+ (`mysql2/promise` murni, tanpa ORM)** sesuai dokumen Source of Truth di `sot_backend/`.

> **Status Saat Ini:** **Phase 5 — Master Data Admin & WhatsApp Gateway (Fonnte)** (seluruh 31 endpoint REST API telah selesai diimplementasikan).  
> Tahap berikutnya adalah **Phase 6 — Final Verification, Security Audit & Integrasi Penuh dengan MySQL 8+ / Frontend**.

---

## Prasyarat
- Node.js `v18.0.0` atau lebih baru
- npm `v9+` (pada Windows PowerShell dengan execution policy ketat, gunakan `npm.cmd`)
- MySQL Server `8.0+`

---

## Langkah Instalasi & Setup Lokal

### 1. Pasang Dependensi
```bash
npm install
```
*(Windows PowerShell bila `npm.ps1` diblokir: `npm.cmd install`)*

### 2. Konfigurasi Environment
Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL lokal Anda:
```bash
cp .env.example .env
```
*(Windows PowerShell: `Copy-Item .env.example .env`)*

Variabel utama pada `.env`:
- `PORT`: default `5000`
- `NODE_ENV`: `development` atau `production`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`, `JWT_EXPIRES_IN` (digunakan mulai Phase 2)
- `CORS_ORIGIN`: default `http://localhost:5173`
- `FONNTE_TOKEN`: opsional (digunakan mulai Phase 5)

### 3. Impor Skema & Data Demo MySQL 8+
```bash
mysql -u root -p < sot_backend/database/demoData.sql
```
Atau impor file `sot_backend/database/demoData.sql` melalui phpMyAdmin / MySQL Workbench / DBeaver.

### 3b. Seed Hash Password Akun Demo (Phase 2)
```bash
npm run seed:users
```
Perintah ini mengisi hash `bcryptjs` valid (salt round 10) untuk akun demo `admin` (`admin123`) dan `panitia` (`panitia123`) serta mengaktifkan `is_active = 1` pada tabel `users`. Password default dapat diganti melalui `SEED_ADMIN_PASSWORD` dan `SEED_PANITIA_PASSWORD`.

> **Catatan:** Data pada `demoData.sql` seluruhnya bersifat fiktif/simulasi.

### 4. Menjalankan Server
- Mode development (auto-reload):
  ```bash
  npm run dev
  ```
- Mode standar:
  ```bash
  npm start
  ```

---

## Pengujian Phase 1 & Phase 2

### 1. Health Check
```bash
curl http://localhost:5000/api/v1/health
```
- Jika MySQL terhubung → HTTP `200 OK` dengan `success: true`, `data.status: "ok"`, `data.database.connected: true`, dan `data.database.latencyMs`.
- Jika MySQL belum aktif/kredensial belum sesuai → HTTP `503 Service Unavailable` dengan `success: false`, `data.status: "degraded"`, `data.database.connected: false`, dan `meta.errorCode: "DB_UNAVAILABLE"`.

### 2. Autentikasi & Dashboard Summary (Phase 2)
- `POST /api/v1/auth/login` — login petugas (`{ username, password }`) → mengembalikan `{ token, user }`.
- `GET /api/v1/auth/me` — profil petugas aktif (Bearer JWT).
- `POST /api/v1/auth/logout` — konfirmasi logout (Bearer JWT).
- `GET /api/v1/admin/dashboard/summary` — ringkasan statistik & `programBreakdown` per jenjang kelas (Bearer JWT, role `admin` atau `panitia`).

### 3. Konten Publik & Pengumuman (Phase 3)
- `GET /api/v1/public/home` — data teragregasi Beranda (`institution`, `hero`, `infoCards`, `steps`, `classes`, `schedules`, `requirements`).
- `GET /api/v1/public/institution` — profil lembaga, hero, dan `settings`.
- `GET /api/v1/public/programs` — daftar program kelas & kuota.
- `GET /api/v1/public/schedules` — jadwal tahapan PPDB.
- `GET /api/v1/public/requirements` — persyaratan administrasi.
- `GET /api/v1/announcements` — daftar pengumuman terbit (filter opsional `?category=Jadwal|Informasi|PPDB`).
- `GET /api/v1/announcements/:id` — detail pengumuman terbit.
- `POST /api/v1/admin/announcements` — tambah pengumuman (Bearer JWT, `admin` / `panitia`).
- `PATCH /api/v1/admin/announcements/:id` — ubah pengumuman (Bearer JWT, `admin` / `panitia`).
- `DELETE /api/v1/admin/announcements/:id` — hapus pengumuman (Bearer JWT, `admin` only).

### 4. Pendaftaran, Verifikasi, Histori & Ekspor CSV (Phase 4)
- `POST /api/v1/registrations` — submit pendaftaran baru atomik (mendukung `multipart/form-data` unggahan fisik PDF/JPG/PNG maks. 5 MB per dokumen untuk `berkas_kk`, `berkas_ktp_orang_tua`, dan `berkas_akta_kelahiran`; cek `registration_open`, validasi unik NIK `409 DUPLICATE_NIK`, generate `RAFI-2026-XXXXX` via `FOR UPDATE`, insert 3 dokumen & histori awal).
- `GET /api/v1/admin/applicants` — daftar pendaftar terfilter (`status`, `program`, `search`, `page`, `limit`).
- `GET /api/v1/admin/applicants/:id` — detail pendaftar + dokumen (`:id` dapat berupa nomor pendaftaran atau numeric ID).
- `PATCH /api/v1/admin/applicants/:id/status` — update status & catatan panitia + catat histori dalam transaksi.
- `PATCH /api/v1/admin/applicants/:id/documents/:docType` — update status verifikasi dokumen (`berkas_kk`/`berkas_ktp_orang_tua`/`berkas_akta_kelahiran`).
- `GET /api/v1/admin/applicants/:id/documents/:docType/file` — lihat atau unduh (`?download=1`) file dokumen pendaftar (Bearer JWT, `admin` / `panitia`).
- `PUT /api/v1/admin/applicants/:id/documents/:docType/file` — unggah / ganti file dokumen pendaftar (`multipart/form-data`, field `file`, Bearer JWT, `admin` / `panitia`).
- `GET /api/v1/admin/applicants/:id/history` — riwayat kronologis perubahan status.
- `DELETE /api/v1/admin/applicants/:id` — hapus pendaftar beserta file dokumen fisiknya (`admin` only).
- `GET /api/v1/admin/reports/applicants/export` — unduh CSV UTF-8 BOM terfilter dengan proteksi formula injection.

### 5. Master Data Admin & WhatsApp Gateway (Phase 5)
- `PUT /api/v1/admin/institution` — perbarui profil lembaga & hero (`admin` only).
- `PATCH /api/v1/admin/programs/:id` — perbarui kuota & rasio program kelas (`admin` only; menyelaraskan `quota_label` otomatis).
- `PUT /api/v1/admin/schedules/:id` — perbarui tahapan jadwal PPDB (`admin` only).
- `PUT /api/v1/admin/settings/:key` — perbarui pengaturan PPDB seperti `registration_open` (`admin` only).
- `GET /api/v1/admin/whatsapp/device` — cek koneksi & sisa kuota perangkat Fonnte (`admin` / `panitia`).
- `POST /api/v1/admin/whatsapp/send` — kirim pesan WhatsApp kustom + log ke `whatsapp_logs` (`admin` / `panitia`).
- `POST /api/v1/admin/applicants/:id/notify-whatsapp` — kirim notifikasi status pendaftar (template otomatis bila `message` kosong) (`admin` / `panitia`).

### 6. Rute Tidak Dikenal (404 Envelope)
```bash
curl http://localhost:5000/api/v1/unknown
```
Mengembalikan HTTP `404 Not Found` dengan envelope standar `{ success: false, message, data: null, meta: { errorCode: "NOT_FOUND" } }`.

---

## Struktur Folder (Hingga Phase 2)
```text
ppdb-ra-fithrah-insani-backend/
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── src/
    ├── config/
    │   ├── env.js
    │   └── database.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   └── errorHandler.js
    ├── repositories/
    │   ├── userRepository.js
    │   └── applicantRepository.js
    ├── services/
    │   ├── healthService.js
    │   ├── authService.js
    │   └── adminApplicantService.js
    ├── controllers/
    │   ├── healthController.js
    │   ├── authController.js
    │   └── adminApplicantController.js
    ├── routes/
    │   ├── index.js
    │   ├── healthRoutes.js
    │   ├── authRoutes.js
    │   └── adminRoutes.js
    ├── scripts/
    │   └── seedUsers.js
    ├── utils/
    │   ├── AppError.js
    │   ├── asyncHandler.js
    │   └── response.js
    ├── app.js
    └── server.js
```
