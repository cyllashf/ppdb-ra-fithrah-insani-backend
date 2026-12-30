# Execution Prompt — Backend Phase 1: Project Foundation & Database Setup

Salin prompt di bawah ini kepada coding agent untuk mengeksekusi **Phase 1** pengembangan backend PPDB RA. Fithrah Insani setelah seluruh dokumen SOT di `sot_backend/` disetujui oleh pemilik proyek.

---

Kamu bertindak sebagai **Senior Backend Engineer (Node.js, Express.js, MySQL 8+)** untuk proyek **Sistem Informasi PPDB RA. Fithrah Insani**.

## 1. Dokumen Source of Truth yang Wajib Dibaca Terlebih Dahulu
Sebelum menulis satu baris kode pun, baca dan pahami seluruh dokumen berikut:
- `sot_backend/agent.md`
- `sot_backend/docs/prd.md`
- `sot_backend/docs/implementation_plan.md`
- `sot_backend/docs/API_SPECH.md`
- `sot_backend/database/demoData.sql`

Dokumen-dokumen di atas adalah **Source of Truth (SOT)** resmi backend. Patuhi seluruh aturan arsitektur, format envelope `{ success, message, data, meta }`, serta larangan keras (**tanpa ORM**, wajib `mysql2/promise` murni, wajib parameterized query, jangan ubah file frontend).

## 2. Tujuan Eksekusi Saat Ini (Phase Gate)
Kerjakan **HANYA Phase 1 — Foundation, Database Pool & Health Check** sesuai `sot_backend/docs/implementation_plan.md`.  
**DILARANG** mengimplementasikan endpoint Auth/Login, Public Content, Announcements, Registrations, Admin CRUD, atau WhatsApp Gateway (Phase 2–5) pada tahap ini.

## 3. Langkah Pekerjaan Phase 1
1. **Inspeksi Lingkungan:**
   - Cek versi Node.js, npm (gunakan `npm.cmd` bila PowerShell membatasi `npm.ps1`), serta ketersediaan MySQL 8+ lokal.
   - Pastikan tidak mengubah file frontend React di root (`src/`, `package.json`, `index.html`, dll.).
2. **Setup Proyek `backend/`:**
   - Buat folder `backend/` dan inisialisasi `backend/package.json` dengan module style konsisten (CommonJS atau ESM di seluruh file).
   - Pasang dependency inti saja: `express`, `mysql2`, `dotenv`, `cors`, `helmet`, `bcryptjs`, `jsonwebtoken` (plus `nodemon` di `devDependencies` bila diperlukan).
   - Tambahkan script `"start": "node src/server.js"` dan `"dev": "nodemon src/server.js"` (atau `node --watch src/server.js`).
3. **Konfigurasi Environment & Database Pool:**
   - Buat `backend/.env.example` berisi:
     `PORT`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `FONNTE_TOKEN` (opsional, biarkan kosong di contoh).
   - Buat `backend/.gitignore` (abaikan `node_modules/`, `.env`, `*.log`).
   - Buat `backend/src/config/env.js` untuk membaca & memvalidasi konfigurasi `.env`.
   - Buat `backend/src/config/database.js` menggunakan `mysql2/promise` (`createPool`) lengkap dengan `testConnection()` (menjalankan `SELECT 1` dan mengembalikan latency) dan `withTransaction(callback)`.
4. **Utilitas & Middleware Dasar:**
   - Buat `backend/src/utils/AppError.js` (`message`, `statusCode`, `errorCode`, `errors`).
   - Buat `backend/src/utils/asyncHandler.js`.
   - Buat `backend/src/utils/response.js` (helper `sendSuccess` & `sendError` dengan envelope `{ success, message, data, meta }`).
   - Buat `backend/src/middleware/errorHandler.js` (`notFoundHandler` untuk `404` dengan `meta.errorCode = 'NOT_FOUND'` dan `globalErrorHandler` terpusat termasuk pemetaan error MySQL umum).
5. **Health Check (`GET /api/v1/health`):**
   - Buat `backend/src/services/healthService.js`, `backend/src/controllers/healthController.js`, dan `backend/src/routes/healthRoutes.js`.
   - Jalankan `SELECT 1` melalui pool `mysql2/promise` dan kembalikan JSON persis mengikuti spesifikasi `GET /api/v1/health` pada `sot_backend/docs/API_SPECH.md` (`200 OK` jika DB terhubung, `503 DB_UNAVAILABLE` jika DB gagal).
6. **Aplikasi Express, Entry Point & README:**
   - Buat `backend/src/routes/index.js` (mount `/health` di bawah `/api/v1`).
   - Buat `backend/src/app.js` (pasang `helmet()`, `cors()` sesuai `CORS_ORIGIN`, `express.json()`, routes `/api/v1`, `notFoundHandler`, `globalErrorHandler`).
   - Buat `backend/src/server.js` (startup log, cek koneksi DB awal tanpa crash keras bila hanya ingin menyajikan status degraded di `/health` — atau dokumentasikan perilaku startup secara jelas, listen pada `PORT`, graceful shutdown `SIGINT`/`SIGTERM` menutup HTTP server & MySQL pool).
   - Buat `backend/README.md` berisi prasyarat, cara impor `sot_backend/database/demoData.sql`, setup `.env`, cara menjalankan server, dan batasan Phase 1.

## 4. Checklist Verifikasi Phase 1
Pastikan seluruh poin berikut dicek dan dilaporkan **secara jujur**:
- [ ] Struktur folder `backend/` sesuai `sot_backend/docs/implementation_plan.md`.
- [ ] Tidak ada ORM dan tidak ada query string concatenation di seluruh kode.
- [ ] `sot_backend/database/demoData.sql` dapat diimpor bersih ke MySQL 8+ (atau jelaskan kondisi jika MySQL lokal belum terpasang/belum dikonfigurasi).
- [ ] Server Express berjalan tanpa syntax/runtime error.
- [ ] Uji `GET /api/v1/health` mengembalikan JSON envelope `{ success, message, data, meta }` dengan status koneksi DB aktual.
- [ ] Uji rute tidak dikenal (mis. `GET /api/v1/unknown`) mengembalikan HTTP `404` dengan format envelope error standar.
- [ ] Tidak ada file frontend di root yang diubah.

## 5. Stop Condition (Wajib Dipatuhi)
Setelah seluruh checklist Phase 1 selesai dan diverifikasi:
1. Sajikan ringkasan implementasi Phase 1, daftar file yang dibuat, perintah menjalankan/menguji, dan hasil validasi yang **benar-benar dijalankan** (apa adanya).
2. **BERHENTI** dan minta persetujuan eksplisit dari pemilik proyek sebelum melanjutkan ke **Phase 2 — Autentikasi Petugas, RBAC & Statistik Dashboard**.
