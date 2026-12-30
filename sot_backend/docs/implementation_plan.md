# Implementation Plan — Backend PPDB RA. Fithrah Insani

**Status:** Draft untuk persetujuan pemilik proyek  
**Versi:** 1.0  
**Tech Stack:** Node.js (v18+), Express.js, MySQL 8.0+ (`mysql2/promise` tanpa ORM), JWT, `bcryptjs`, `helmet`, `cors`, `dotenv`  
**Prinsip Utama:** *Phase-gated execution* — setiap fase harus diverifikasi secara nyata dan mendapat persetujuan eksplisit pemilik proyek sebelum melanjutkan ke fase berikutnya.

---

## Arsitektur & Struktur Folder Modular Target

Backend ditempatkan di folder `backend/` (terpisah dari kode frontend React di root workspace agar tidak mengganggu build frontend):

```text
backend/
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── src/
    ├── config/
    │   ├── env.js                   # Pembacaan & validasi variabel environment
    │   └── database.js              # MySQL2 pool, testConnection(), withTransaction()
    ├── middleware/
    │   ├── authMiddleware.js        # Verifikasi Bearer JWT (authenticate) & RBAC (authorizeRoles)
    │   ├── errorHandler.js          # notFoundHandler (404) & globalErrorHandler
    │   └── validateRequest.js       # Validasi ringan payload/query/params (tanpa bloat)
    ├── repositories/                # Layer akses DB murni (100% parameterized SQL)
    │   ├── userRepository.js
    │   ├── publicContentRepository.js
    │   ├── announcementRepository.js
    │   ├── applicantRepository.js
    │   ├── masterDataRepository.js
    │   └── whatsappLogRepository.js
    ├── services/                    # Layer logika bisnis & orkestrasi transaksi
    │   ├── healthService.js
    │   ├── authService.js
    │   ├── publicContentService.js
    │   ├── announcementService.js
    │   ├── registrationService.js
    │   ├── adminApplicantService.js
    │   ├── masterDataService.js
    │   └── whatsappService.js       # Integrasi server-side Fonnte API
    ├── controllers/                 # Layer HTTP (baca req -> panggil service -> send response)
    │   ├── healthController.js
    │   ├── authController.js
    │   ├── publicContentController.js
    │   ├── announcementController.js
    │   ├── registrationController.js
    │   ├── adminApplicantController.js
    │   ├── masterDataController.js
    │   └── whatsappController.js
    ├── routes/                      # Registrasi route & pemasangan middleware
    │   ├── index.js                 # Agregasi seluruh route di bawah /api/v1
    │   ├── healthRoutes.js
    │   ├── authRoutes.js
    │   ├── publicRoutes.js
    │   ├── announcementRoutes.js
    │   ├── registrationRoutes.js
    │   ├── adminRoutes.js
    │   └── whatsappRoutes.js
    ├── utils/
    │   ├── AppError.js              # Class error operasional standar
    │   ├── asyncHandler.js          # Wrapper catch async route/controller
    │   ├── response.js              # Helper envelope { success, message, data, meta }
    │   ├── validators.js            # Helper validasi NIK, HP Indonesia, enum status, dll.
    │   └── csvHelper.js             # Generator CSV UTF-8 BOM + anti formula injection
    ├── scripts/
    │   └── seedUsers.js             # Seed hash bcryptjs valid untuk admin & panitia (Phase 2)
    ├── app.js                       # Konfigurasi aplikasi Express
    └── server.js                    # Entry point, DB check saat startup & graceful shutdown
```

### Aturan Alur Dependency Antar Layer
```text
routes  ──▶  middleware  ──▶  controllers  ──▶  services  ──▶  repositories  ──▶  MySQL Pool
                                                                     │
                                              (external API) ◀───────┘ (hanya whatsappService -> Fonnte)
```
- `controllers` **DILARANG** memanggil `database.js` atau menulis query SQL langsung.
- `repositories` **DILARANG** memanggil `res`/`req` atau mengembalikan format HTTP envelope.
- `services` menampung seluruh logika bisnis, validasi domain, pemetaan snake_case ↔ camelCase, serta orkestrasi `withTransaction`.

---

## Rencana Fase Implementasi (Phase-Gated)

### Phase 0 — Source of Truth (SOT) Approval *(Fase Saat Ini)*
- **Output:**
  - `sot_backend/database/demoData.sql`
  - `sot_backend/docs/prd.md`
  - `sot_backend/docs/implementation_plan.md`
  - `sot_backend/docs/API_SPECH.md`
  - `sot_backend/agent.md`
  - `sot_backend/EXECUTION_PROMPT_BACKEND_PHASE_1.md`
- **Batasan:** Tidak boleh menulis kode aplikasi backend (`backend/src/*.js`, `backend/package.json`).
- **Definition of Done:** Seluruh 6 dokumen selesai, saling konsisten 100% dengan frontend, dan disetujui pemilik proyek.
- **Gate:** Berhenti dan minta persetujuan eksplisit sebelum memulai Phase 1.

---

### Phase 1 — Foundation, Database Pool & Health Check
- **Output:**
  - Struktur awal `backend/` (`package.json`, `.env.example`, `.gitignore`, `README.md`).
  - `src/config/env.js`, `src/config/database.js` (`createPool`, `testConnection`, `withTransaction`).
  - `src/utils/AppError.js`, `src/utils/asyncHandler.js`, `src/utils/response.js`.
  - `src/middleware/errorHandler.js` (`notFoundHandler`, `globalErrorHandler`).
  - `src/controllers/healthController.js`, `src/routes/healthRoutes.js`, `src/routes/index.js`.
  - `src/app.js` dan `src/server.js` (termasuk graceful shutdown `SIGINT`/`SIGTERM`).
- **Validasi:**
  - `npm install` berhasil tanpa dependency ORM.
  - `sot_backend/database/demoData.sql` dapat diimpor bersih ke MySQL 8+ (atau dilaporkan jujur jika MySQL lokal belum tersedia).
  - `GET /api/v1/health` mengembalikan envelope standar `{ success, message, data, meta }` dengan status DB aktual.
  - `GET /api/v1/unknown` mengembalikan HTTP `404` dengan envelope error standar.
- **Gate:** Berhenti dan laporkan hasil verifikasi; tunggu persetujuan sebelum Phase 2.

---

### Phase 2 — Autentikasi Petugas, RBAC & Statistik Dashboard
- **Output:**
  - `src/scripts/seedUsers.js` untuk mengisi hash `bcryptjs` valid pada akun demo `admin` (`admin123`) dan `panitia` (`panitia123`) dan mengaktifkan `is_active = 1`.
  - `src/middleware/authMiddleware.js` (`authenticate` JWT Bearer & `authorizeRoles`).
  - `src/repositories/userRepository.js`, `src/services/authService.js`, `src/controllers/authController.js`, `src/routes/authRoutes.js`.
  - Implementasi endpoint:
    - `POST /api/v1/auth/login`
    - `GET /api/v1/auth/me`
    - `POST /api/v1/auth/logout`
    - `GET /api/v1/admin/dashboard/summary`
- **Validasi:**
  - Login valid `admin` & `panitia` mengembalikan JWT dan tidak membocorkan `password_hash`.
  - Login password salah mengembalikan `401 INVALID_CREDENTIALS`.
  - Akses `/auth/me` dan `/admin/dashboard/summary` tanpa token mengembalikan `401`.
  - Summary menghitung tepat `totalCount`, `waitingCount`, `repairCount`, `acceptedCount`, `rejectedCount`, dan `programBreakdown` dari data `demoData.sql`.
- **Gate:** Berhenti dan tunggu persetujuan sebelum Phase 3.

---

### Phase 3 — Konten Publik & Pengumuman (Read + Admin CRUD)
- **Output:**
  - `publicContentRepository.js`, `publicContentService.js`, `publicContentController.js`, `publicRoutes.js`.
  - `announcementRepository.js`, `announcementService.js`, `announcementController.js`, `announcementRoutes.js`.
  - Implementasi endpoint:
    - `GET /api/v1/public/home`
    - `GET /api/v1/public/institution` (beserta `settings`)
    - `GET /api/v1/public/programs`
    - `GET /api/v1/public/schedules`
    - `GET /api/v1/public/requirements`
    - `GET /api/v1/announcements` (filter `?category=`)
    - `GET /api/v1/announcements/:id`
    - `POST /api/v1/admin/announcements` (Admin/Panitia)
    - `PATCH /api/v1/admin/announcements/:id` (Admin/Panitia)
    - `DELETE /api/v1/admin/announcements/:id` (Admin Only)
- **Validasi:**
  - Seluruh response camelCase cocok dengan ekspektasi `PublicDataContext.jsx` dan `Announcements.jsx`.
  - `panitia` ditolak (`403`) saat mencoba `DELETE /api/v1/admin/announcements/:id`.
- **Gate:** Berhenti dan tunggu persetujuan sebelum Phase 4.

---

### Phase 4 — Core Pendaftaran, Verifikasi Berkas, Histori & Ekspor CSV
- **Output:**
  - `src/utils/validators.js`, `src/utils/csvHelper.js`.
  - `applicantRepository.js`, `registrationService.js`, `adminApplicantService.js`, `registrationController.js`, `adminApplicantController.js`, `registrationRoutes.js`, `adminRoutes.js`.
  - Implementasi endpoint:
    - `POST /api/v1/registrations` (transaksi atomik: counter `FOR UPDATE`, cek `registration_open`, cek duplikat NIK `409 DUPLICATE_NIK`, insert applicant + 3 dokumen + histori awal)
    - `GET /api/v1/registrations/status?keyword=` (`404 APPLICANT_NOT_FOUND` bila tidak ada)
    - `GET /api/v1/admin/applicants` (filter `status`, `program`, `search`, paginasi `page`/`limit`)
    - `GET /api/v1/admin/applicants/:id`
    - `PATCH /api/v1/admin/applicants/:id/status` (transaksi update status + insert histori)
    - `PATCH /api/v1/admin/applicants/:id/documents/:docType`
    - `GET /api/v1/admin/applicants/:id/history`
    - `DELETE /api/v1/admin/applicants/:id` (Admin Only)
    - `GET /api/v1/admin/reports/applicants/export` (CSV UTF-8 BOM, sanitasi formula injection)
- **Validasi:**
  - Pendaftaran baru menghasilkan nomor berurutan (`RAFI-2026-00127`, dst.) dan ter-rollback penuh jika terjadi error di tengah transaksi.
  - NIK duplikat mengembalikan `409 DUPLICATE_NIK`.
  - Pendaftaran ditolak `403 REGISTRATION_CLOSED` saat `registration_open = false`.
  - Status & dokumen berubah dan tercatat kronologis di `/history`.
  - File CSV terbuka rapi di Excel (UTF-8 BOM) dan tidak memicu formula injection.
- **Gate:** Berhenti dan tunggu persetujuan sebelum Phase 5.

---

### Phase 5 — Master Data Admin & WhatsApp Gateway (Fonnte)
- **Output:**
  - `masterDataRepository.js`, `masterDataService.js`, `masterDataController.js`.
  - `whatsappLogRepository.js`, `whatsappService.js`, `whatsappController.js`, `whatsappRoutes.js`.
  - Implementasi endpoint:
    - `PUT /api/v1/admin/institution` (Admin Only)
    - `PATCH /api/v1/admin/programs/:id` (Admin Only)
    - `PUT /api/v1/admin/schedules/:id` (Admin Only)
    - `PUT /api/v1/admin/settings/:key` (Admin Only)
    - `GET /api/v1/admin/whatsapp/device` (Admin/Panitia)
    - `POST /api/v1/admin/whatsapp/send` (Admin/Panitia)
    - `POST /api/v1/admin/applicants/:id/notify-whatsapp` (Admin/Panitia)
- **Validasi:**
  - `panitia` mendapat `403 FORBIDDEN` pada seluruh endpoint `/admin/institution`, `/admin/programs/:id`, `/admin/schedules/:id`, `/admin/settings/:key`.
  - Perubahan master data langsung tercermin pada `GET /api/v1/public/home` dan `GET /api/v1/public/institution`.
  - Jika `FONNTE_TOKEN` kosong, endpoint WhatsApp mengembalikan `503 WHATSAPP_NOT_CONFIGURED` secara informatif dan tidak membocorkan token.
- **Gate:** Berhenti dan tunggu persetujuan sebelum Phase 6.

---

### Phase 6 — Final Verification, Security Audit & Dokumentasi
- **Output:**
  - Pengujian end-to-end seluruh endpoint menggunakan `PPDB_RA_Fithrah_Insani.postman_collection.json` atau skrip verifikasi HTTP.
  - Uji integrasi penuh dengan frontend React (`npm run dev` + `VITE_API_BASE_URL=http://localhost:5000/api/v1`).
  - Audit keamanan kode: tidak ada string concatenation SQL, tidak ada `password_hash` di respons, tidak ada ORM, tidak ada secret ter-commit.
  - Pembaruan `backend/README.md` (instalasi, seed, daftar env, cara tes Postman, batasan demo).
- **Definition of Done Final:**
  - Seluruh FR-01 s.d. FR-17 berjalan sesuai `API_SPECH.md`.
  - Seluruh hasil pengujian dan batasan lokal dilaporkan dengan jujur.
  - Tidak ada perubahan tak disengaja pada file frontend/SOT tanpa persetujuan.
