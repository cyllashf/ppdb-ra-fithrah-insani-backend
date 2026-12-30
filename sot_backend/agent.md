# agent.md — Kontrak Kerja Agent Backend

## 1. Identitas Proyek
- **Proyek:** Backend REST API — Sistem Informasi PPDB RA. Fithrah Insani
- **Folder Target:** `backend/` (terpisah dari frontend React + Vite di root workspace)
- **Tech Stack Wajib:** Node.js (v18+), Express.js, MySQL 8.0+ dengan `mysql2/promise` murni, `dotenv`, `cors`, `helmet`, `bcryptjs`, `jsonwebtoken`.
- **Integrasi Opsional:** WhatsApp Gateway Fonnte (server-side HTTP call; token wajib di `.env`).

---

## 2. Urutan Prioritas Source of Truth (SOT)
Jika terjadi perbedaan penafsiran atau konflik, ikuti urutan prioritas berikut:
1. Instruksi terbaru yang secara eksplisit disetujui pemilik proyek.
2. `sot_backend/docs/API_SPECH.md` (kontrak endpoint, envelope, status code, error code).
3. `sot_backend/database/demoData.sql` (skema tabel, tipe data, constraint, FK, data seed demo).
4. `sot_backend/docs/prd.md` (visi, scope, FR/NFR, aturan bisnis).
5. `sot_backend/docs/implementation_plan.md` (arsitektur folder dan gate fase).
6. Kode frontend aktual (`src/services/ppdbApi.js`, `src/services/apiClient.js`, `src/pages/*`, `PPDB_RA_Fithrah_Insani.postman_collection.json`).

Jika ditemukan konflik antar SOT, **berhenti pada bagian yang konflik** dan minta klarifikasi pemilik proyek.

---

## 3. Aturan Wajib (Mandatory Rules)
1. **Pisahkan Layer Secara Ketat:**
   - `routes/` → definisi endpoint & pemasangan middleware.
   - `middleware/` → auth JWT, RBAC, validasi request, error handler.
   - `controllers/` → baca `req`, panggil `service`, kembalikan envelope melalui `utils/response.js`.
   - `services/` → logika bisnis, transaksi (`withTransaction`), pemetaan camelCase ↔ snake_case, panggilan eksternal Fonnte.
   - `repositories/` → akses MySQL 8+ murni dengan `mysql2/promise` (`execute`).
2. **Parameterized Query 100%:** Seluruh query SQL wajib memakai placeholder `?`. Sorting/filter dinamis wajib memakai whitelist eksplisit.
3. **Transaksi SQL untuk Operasi Multi-Tabel:** Pendaftaran baru (`applicants` + `registration_counters` `FOR UPDATE` + `applicant_documents` + `applicant_status_history`) dan perubahan status pendaftar (`applicants` + `applicant_status_history`) wajib memakai `withTransaction`.
4. **Envelope Respons Seragam:** `{ success, message, data, meta }` untuk seluruh endpoint JSON, termasuk error `404` dan `500`.
5. **Validasi Input & Error Operasional:** Gunakan `AppError` dan `asyncHandler`; tangani kode error MySQL (`ER_DUP_ENTRY`, dll.) tanpa membocorkan stack trace di production.
6. **Keamanan & Privasi:**
   - Password wajib di-hash dengan `bcryptjs` (salt round ≥ 10).
   - Jangan pernah mengembalikan `password_hash` di respons API atau log.
   - Gunakan data fiktif demo; jangan memasukkan data pribadi nyata.
   - Rahasia (`DB_PASSWORD`, `JWT_SECRET`, `FONNTE_TOKEN`) wajib berada di `.env` dan tercantum di `.gitignore`.
7. **Phase Gate Wajib:** Kerjakan **HANYA** satu fase yang diminta dalam satu giliran. Setelah verifikasi selesai, **BERHENTI** dan minta persetujuan eksplisit sebelum lanjut ke fase berikutnya.
8. **Kejujuran Validasi:** Laporkan hasil tes apa adanya. Jika MySQL lokal belum tersedia atau tes belum dijalankan, nyatakan secara eksplisit — jangan pernah mengklaim berhasil tanpa bukti.

---

## 4. Larangan Keras (Hard Prohibitions)
- **DILARANG** menggunakan ORM atau query builder berat (`Prisma`, `Sequelize`, `TypeORM`, `Knex`, `Drizzle`, dll.).
- **DILARANG** melakukan string concatenation atau interpolasi template literal untuk nilai user di dalam query SQL.
- **DILARANG** menulis query SQL di dalam `controllers/` atau `routes/`.
- **DILARANG** mengubah atau menghapus file frontend (`src/*`, `index.html`, `package.json` root) atau dokumen SOT tanpa persetujuan eksplisit.
- **DILARANG** mengimplementasikan fitur di luar scope PRD (upload file biner ke storage, payment gateway, email gateway, analytics pihak ketiga).
- **DILARANG** melanjutkan ke fase berikutnya tanpa persetujuan pemilik proyek.
- **DILARANG** memalsukan hash password, data terkirim WhatsApp, atau hasil pengujian.

---

## 5. Checklist Sebelum Menutup Setiap Fase
- [ ] Seluruh file berada pada layer folder yang tepat sesuai `sot_backend/docs/implementation_plan.md`.
- [ ] Tidak ada ORM atau SQL string concatenation di seluruh perubahan.
- [ ] Seluruh endpoint baru sesuai kontrak `sot_backend/docs/API_SPECH.md`.
- [ ] Hasil perintah verifikasi (`npm install`, start server, curl/HTTP test) dicatat jujur.
- [ ] Ringkasan perubahan, cara menjalankan, dan permintaan persetujuan untuk fase berikutnya disampaikan kepada pemilik proyek.
