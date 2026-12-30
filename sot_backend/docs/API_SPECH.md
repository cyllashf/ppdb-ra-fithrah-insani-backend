# API Specification — Backend PPDB RA. Fithrah Insani

**Versi API:** `v1`  
**Base URL (Lokal):** `http://localhost:5000/api/v1`  
**Referensi Konsumen:** `src/services/apiClient.js`, `src/services/ppdbApi.js`, `PPDB_RA_Fithrah_Insani.postman_collection.json`  
**Referensi Skema DB:** [`sot_backend/database/demoData.sql`](../database/demoData.sql)

---

## 1. Standard Response Envelope

Seluruh endpoint JSON (sukses maupun error) **WAJIB** menggunakan envelope seragam:

```json
{
  "success": true,
  "message": "Pesan deskriptif dalam Bahasa Indonesia",
  "data": {},
  "meta": null
}
```

### Contoh Error Validasi (`422` / `400`)
```json
{
  "success": false,
  "message": "Validasi data pendaftaran gagal.",
  "data": null,
  "meta": {
    "errorCode": "VALIDATION_ERROR",
    "errors": {
      "nik": "NIK harus terdiri dari 16 digit angka.",
      "parentPhone": "Format nomor telepon tidak valid (contoh: 081234567890)."
    }
  }
}
```
> **Penting:** `src/services/apiClient.js` membaca `payload.success`, `payload.message`, `payload.meta.errorCode`, dan `payload.meta.errors` secara langsung.

---

## 2. HTTP Status Codes & Error Codes

| HTTP Status | Kapan Digunakan | Contoh `meta.errorCode` |
|---|---|---|
| `200 OK` | Permintaan baca / update / hapus / logout berhasil | — |
| `201 Created` | Resource baru berhasil dibuat (`POST /registrations`, `POST /admin/announcements`) | — |
| `400 Bad Request` | Sintaks JSON / parameter tidak valid | `BAD_REQUEST` |
| `401 Unauthorized` | Token tidak ada, tidak valid, kedaluwarsa, atau kredensial login salah | `UNAUTHORIZED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` |
| `403 Forbidden` | Peran tidak diizinkan (RBAC) atau pendaftaran sedang ditutup | `FORBIDDEN`, `REGISTRATION_CLOSED` |
| `404 Not Found` | Endpoint atau data tidak ditemukan | `NOT_FOUND`, `APPLICANT_NOT_FOUND`, `ANNOUNCEMENT_NOT_FOUND` |
| `409 Conflict` | Konflik data unik (mis. NIK sudah terdaftar) | `DUPLICATE_NIK`, `DUPLICATE_ENTRY` |
| `422 Unprocessable Entity` | Validasi aturan domain gagal | `VALIDATION_ERROR` |
| `500 Internal Server Error` | Error tak terduga di sisi server | `INTERNAL_ERROR` |
| `503 Service Unavailable` | Database tidak terhubung atau Fonnte belum dikonfigurasi | `DB_UNAVAILABLE`, `WHATSAPP_NOT_CONFIGURED`, `WHATSAPP_GATEWAY_ERROR` |

---

## 3. Autentikasi & Otorisasi

- Mekanisme: **Bearer JWT** pada header:
  ```http
  Authorization: Bearer <token>
  ```
- Payload JWT: `{ sub: userId, username, fullName, role }` (`role` ∈ `['admin', 'panitia']`).
- Masa berlaku default: `JWT_EXPIRES_IN` (mis. `1d`).
- Ketika client menerima `401` pada request ber-auth, frontend (`apiClient.js`) otomatis menghapus token lokal dan memicu event `rafi:auth-expired`.

---

## 4. A. System Health

### `GET /api/v1/health`
- **Auth:** Publik
- **Deskripsi:** Memeriksa status server Express dan konektivitas pool MySQL melalui `SELECT 1`.
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Server dan database berjalan normal.",
  "data": {
    "status": "ok",
    "service": "ppdb-ra-fithrah-insani-api",
    "environment": "development",
    "database": {
      "connected": true,
      "latencyMs": 3
    },
    "uptimeSeconds": 124.5,
    "timestamp": "2026-12-25T14:30:00.000Z"
  },
  "meta": null
}
```
- **Response `503 Service Unavailable`** (jika DB terputus):
```json
{
  "success": false,
  "message": "Server aktif, namun koneksi database bermasalah.",
  "data": {
    "status": "degraded",
    "database": {
      "connected": false
    },
    "timestamp": "2026-12-25T14:30:00.000Z"
  },
  "meta": {
    "errorCode": "DB_UNAVAILABLE"
  }
}
```

---

## 5. B. Auth

### `POST /api/v1/auth/login`
- **Auth:** Publik
- **Request Body:**
```json
{
  "username": "admin",
  "password": "password-dari-seed"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "<jwt-token>",
    "user": {
      "id": 1,
      "username": "admin",
      "fullName": "Administrator PPDB",
      "role": "admin"
    }
  },
  "meta": null
}
```
- **Error:** `401 INVALID_CREDENTIALS`, `422 VALIDATION_ERROR`.

### `GET /api/v1/auth/me`
- **Auth:** Bearer (`admin`, `panitia`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Profil petugas aktif berhasil diambil.",
  "data": {
    "id": 1,
    "username": "admin",
    "fullName": "Administrator PPDB",
    "role": "admin",
    "lastLoginAt": "2026-12-25T14:25:00.000Z"
  },
  "meta": null
}
```

### `POST /api/v1/auth/logout`
- **Auth:** Bearer (`admin`, `panitia`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Logout berhasil. Silakan hapus token pada perangkat Anda.",
  "data": {
    "loggedOut": true
  },
  "meta": null
}
```

---

## 6. C. Public Content

### `GET /api/v1/public/home`
- **Auth:** Publik
- **Deskripsi:** Agregasi seluruh data halaman Beranda dalam satu request.
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Data beranda berhasil diambil.",
  "data": {
    "institution": {
      "name": "RA. Fithrah Insani",
      "fullName": "Raudhatul Athfal Fithrah Insani",
      "ministry": "Kementerian Agama Republik Indonesia",
      "npsn": "69981234",
      "accreditation": "Terakreditasi A (BAN-PDM)",
      "year": "2026/2027",
      "period": "Gelombang I: 1 Maret – 30 April 2026",
      "address": "Jl. Melati Indah No. 12, Antapani, Kota Bandung, Jawa Barat 40291",
      "phone": "0812-3456-7890",
      "email": "ppdb@rafithrahinsani.sch.id",
      "hours": "Senin – Jumat, 08.00 – 14.30 WIB",
      "headmaster": "Dra. Hj. Siti Khadijah, M.Pd."
    },
    "hero": {
      "title": "Penerimaan Peserta Didik Baru",
      "subtitle": "Tahun Ajaran 2026/2027 • RA. Fithrah Insani",
      "description": "Selamat datang di portal resmi Sistem Informasi PPDB RA. Fithrah Insani. Kami menyelenggarakan pendidikan anak usia dini berbasis nilai-nilai fitrah Islami, pembiasaan adab, dan kurikulum ramah anak yang terpercaya.",
      "imageUrl": "https://picsum.photos/seed/school/1200/600",
      "ctaText": "Formulir Pendaftaran",
      "ctaLink": "/registration",
      "secondaryText": "Cek Status Pendaftaran",
      "secondaryLink": "/status"
    },
    "infoCards": [
      {
        "id": 1,
        "icon": "calendar",
        "title": "Jadwal Gelombang I",
        "content": "Pendaftaran online & penyerahan berkas dibuka 1 Maret s/d 30 April 2026.",
        "themeVariant": "green",
        "badgeLabel": "Agenda PPDB"
      }
    ],
    "steps": [
      {
        "id": 1,
        "step": 1,
        "label": "Pendaftaran Online",
        "desc": "Orang tua mengisi formulir identitas calon santri dan data wali secara lengkap."
      }
    ],
    "classes": [
      {
        "id": 1,
        "code": "KB",
        "name": "Kelompok Bermain (KB)",
        "age": "Usia 3 – 4 Tahun",
        "ratio": "1 Guru : 7 Murid",
        "focus": "Stimulasi sensori-motorik, sosialisasi mandiri, toilet training, dan pengenalan adab harian.",
        "quota": "20 Santri",
        "quotaCapacity": 20
      }
    ],
    "schedules": [
      {
        "id": 1,
        "stage": "Pendaftaran Online Gelombang I",
        "date": "1 Maret – 30 April 2026",
        "status": "Sedang Berlangsung",
        "sortOrder": 1
      }
    ],
    "requirements": [
      {
        "id": 1,
        "text": "Usia calon peserta didik minimal 3 tahun per 1 Juli 2026.",
        "isMandatory": true,
        "sortOrder": 1
      }
    ]
  },
  "meta": null
}
```

### `GET /api/v1/public/institution`
- **Auth:** Publik
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Profil lembaga dan pengaturan PPDB berhasil diambil.",
  "data": {
    "institution": {
      "name": "RA. Fithrah Insani",
      "fullName": "Raudhatul Athfal Fithrah Insani",
      "year": "2026/2027",
      "period": "Gelombang I: 1 Maret – 30 April 2026",
      "phone": "0812-3456-7890",
      "email": "ppdb@rafithrahinsani.sch.id",
      "hours": "Senin – Jumat, 08.00 – 14.30 WIB"
    },
    "hero": {
      "title": "Penerimaan Peserta Didik Baru",
      "subtitle": "Tahun Ajaran 2026/2027 • RA. Fithrah Insani"
    },
    "settings": {
      "registration_open": "true",
      "academic_year_active": "2026/2027",
      "registration_prefix": "RAFI-2026",
      "max_applicants_per_day": "50",
      "whatsapp_auto_notify": "false",
      "demo_mode_notice": "true"
    }
  },
  "meta": null
}
```

### `GET /api/v1/public/programs`
- **Auth:** Publik
- **Response `200 OK`:** Array `classes` seperti pada `/public/home`.

### `GET /api/v1/public/schedules`
- **Auth:** Publik
- **Response `200 OK`:** Array `schedules` seperti pada `/public/home`.

### `GET /api/v1/public/requirements`
- **Auth:** Publik
- **Response `200 OK`:** Array `requirements` seperti pada `/public/home`.

---

## 7. D. Announcements

### `GET /api/v1/announcements`
- **Auth:** Publik (hanya mengembalikan `is_published = 1`)
- **Query Params:** `category` (opsional: `Jadwal`, `Informasi`, `PPDB`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar pengumuman berhasil diambil.",
  "data": [
    {
      "id": 1,
      "date": "15 Mei 2026",
      "publishedAt": "2026-05-15",
      "category": "Jadwal",
      "title": "Surat Edaran Jadwal Pelaksanaan Observasi Santri Baru",
      "summary": "Pemberitahuan kepada seluruh orang tua pendaftar bahwa sesi observasi tatap muka ramah anak dijadwalkan secara bertahap mulai pukul 08.30 WIB di ruang sentra RA Fithrah Insani.",
      "bodyContent": "Assalamu'alaikum Warahmatullahi Wabarakatuh...",
      "isPublished": true
    }
  ],
  "meta": {
    "total": 3
  }
}
```

### `GET /api/v1/announcements/:id`
- **Auth:** Publik
- **Response `200 OK`:** Objek tunggal pengumuman.
- **Error:** `404 ANNOUNCEMENT_NOT_FOUND`.

### `POST /api/v1/admin/announcements`
- **Auth:** Bearer (`admin`, `panitia`)
- **Request Body:**
```json
{
  "publishedDateText": "20 Mei 2026",
  "publishedAt": "2026-05-20",
  "category": "Informasi",
  "title": "Jadwal Pembagian Seragam Santri Baru",
  "summary": "Informasi jadwal pengambilan seragam bagi santri yang telah menyelesaikan daftar ulang.",
  "bodyContent": "Pengambilan seragam dilakukan di sekretariat PPDB mulai pukul 08.30 WIB.",
  "isPublished": true
}
```
- **Response `201 Created`:** Objek pengumuman yang baru dibuat.

### `PATCH /api/v1/admin/announcements/:id`
- **Auth:** Bearer (`admin`, `panitia`)
- **Request Body:** Parsial dari field di atas (`title`, `summary`, `bodyContent`, `category`, `publishedDateText`, `publishedAt`, `isPublished`).
- **Response `200 OK`:** Objek pengumuman terbarui.

### `DELETE /api/v1/admin/announcements/:id`
- **Auth:** Bearer (`admin` **only**)
- **Response `200 OK`:** `{ "id": 1, "deleted": true }`.
- **Error:** `403 FORBIDDEN` (jika role `panitia`), `404 ANNOUNCEMENT_NOT_FOUND`.

---

## 8. E. Registrations (Public)

### `POST /api/v1/registrations`
- **Auth:** Publik
- **Aturan Transaksi:**
  1. Cek `ppdb_settings.registration_open !== 'false'`; jika tutup → `403 REGISTRATION_CLOSED`.
  2. Validasi input wajib (`studentName`, `nickname`, `nik` 16 digit, `gender`, `birthPlace`, `birthDate`, `program`, minimal `fatherName` atau `motherName`, `parentPhone` format HP Indonesia, `address`, `agreeTerms === true`).
  3. Tolak jika `nik` sudah terdaftar → `409 DUPLICATE_NIK`.
  4. Jalankan dalam `withTransaction`: kunci `registration_counters` (`FOR UPDATE`), increment `last_number`, bentuk `registration_no` (mis. `RAFI-2026-00127`), insert `applicants`, insert 3 baris `applicant_documents` (`kk`, `akta`, `foto` status `Sedang Ditinjau`), insert 1 baris awal `applicant_status_history` (`null -> Menunggu`).
- **Request Body:**
```json
{
  "studentName": "Muhammad Rayyan Al-Ghifari",
  "nickname": "Rayyan",
  "nik": "3273012304199999",
  "gender": "Laki-laki",
  "birthPlace": "Bandung",
  "birthDate": "2021-06-15",
  "program": "RA Kelompok A",
  "fatherName": "Dedi Setiawan",
  "motherName": "Rina Marlina",
  "parentPhone": "081234567890",
  "parentJob": "Karyawan Swasta",
  "address": "Jl. Melati Indah No. 12, Antapani, Bandung",
  "kkFile": "kk_rayyan.pdf",
  "aktaFile": "akta_rayyan.pdf",
  "fotoFile": "foto_rayyan.jpg",
  "agreeTerms": true
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Formulir pendaftaran berhasil diterima.",
  "data": {
    "id": "RAFI-2026-00127",
    "registrationId": "RAFI-2026-00127",
    "date": "2026-12-25",
    "status": "Menunggu",
    "studentName": "Muhammad Rayyan Al-Ghifari",
    "nickname": "Rayyan",
    "nik": "3273012304199999",
    "program": "RA Kelompok A",
    "parentPhone": "081234567890"
  },
  "meta": null
}
```

### `GET /api/v1/registrations/status`
- **Auth:** Publik
- **Query Params:** `keyword` (wajib) — nomor pendaftaran (`RAFI-2026-00124`) atau nama lengkap calon santri.
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status pendaftaran ditemukan.",
  "data": {
    "id": "RAFI-2026-00124",
    "registrationId": "RAFI-2026-00124",
    "studentName": "Ahmad Rayyan Al-Ghifari",
    "nickname": "Rayyan",
    "nik": "3273012304190001",
    "gender": "Laki-laki",
    "birthPlace": "Bandung",
    "birthDate": "2021-04-12",
    "program": "RA Kelompok A",
    "parentName": "Dedi Setiawan",
    "parentPhone": "0812-2345-6789",
    "registrationDate": "2026-03-05",
    "status": "Diterima",
    "statusNote": "Selamat! Seluruh berkas administrasi dan observasi telah memenuhi syarat. Silakan mengunduh surat kelulusan dan melakukan daftar ulang.",
    "documents": [
      {
        "type": "akta",
        "name": "Akta Kelahiran",
        "fileName": "akta_rayyan_demo.pdf",
        "status": "Lengkap & Terverifikasi",
        "verificationStatus": "Lengkap & Terverifikasi",
        "remarks": "Dokumen demo lengkap dan terbaca jelas."
      },
      {
        "type": "kk",
        "name": "Kartu Keluarga (KK)",
        "fileName": "kk_rayyan_demo.pdf",
        "status": "Lengkap & Terverifikasi",
        "verificationStatus": "Lengkap & Terverifikasi",
        "remarks": "Dokumen demo sesuai data pendaftaran."
      },
      {
        "type": "foto",
        "name": "Pas Foto 3x4",
        "fileName": "foto_rayyan_demo.jpg",
        "status": "Lengkap & Terverifikasi",
        "verificationStatus": "Lengkap & Terverifikasi",
        "remarks": "Pas foto demo memenuhi ketentuan."
      }
    ]
  },
  "meta": null
}
```
- **Error:** `404 APPLICANT_NOT_FOUND` (jika tidak ditemukan), `422 VALIDATION_ERROR` (jika `keyword` kosong).

---

## 9. F. Admin Applicants & Reports

### `GET /api/v1/admin/dashboard/summary`
- **Auth:** Bearer (`admin`, `panitia`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Ringkasan statistik dashboard berhasil diambil.",
  "data": {
    "stats": {
      "totalCount": 3,
      "waitingCount": 1,
      "repairCount": 1,
      "acceptedCount": 1,
      "rejectedCount": 0
    },
    "programBreakdown": [
      {
        "id": 1,
        "code": "KB",
        "name": "Kelompok Bermain (KB)",
        "quotaCapacity": 20,
        "registeredCount": 1,
        "acceptedCount": 0,
        "remainingQuota": 20
      },
      {
        "id": 2,
        "code": "RA-A",
        "name": "RA Kelompok A",
        "quotaCapacity": 30,
        "registeredCount": 1,
        "acceptedCount": 1,
        "remainingQuota": 29
      },
      {
        "id": 3,
        "code": "RA-B",
        "name": "RA Kelompok B",
        "quotaCapacity": 30,
        "registeredCount": 1,
        "acceptedCount": 0,
        "remainingQuota": 30
      }
    ]
  },
  "meta": null
}
```
> Catatan: `waitingCount` menghitung gabungan status `'Menunggu'` dan `'Diproses'` sesuai label kartu dashboard `"Menunggu / Diproses"`.

### `GET /api/v1/admin/applicants`
- **Auth:** Bearer (`admin`, `panitia`)
- **Query Params:**
  - `status`: `Semua` | `Menunggu` (mencakup `Menunggu` & `Diproses`) | `Diproses` | `Perlu Perbaikan` | `Diterima` | `Ditolak`
  - `program`: `Semua` | `KB` | `RA-A` | `RA-B` | nama program lengkap
  - `search`: kata kunci (nomor pendaftaran, nama santri, nama panggilan, wali, HP, NIK)
  - `page`: default `1`
  - `limit`: default `20` (maks `100`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar pendaftar berhasil diambil.",
  "data": [
    {
      "id": "RAFI-2026-00124",
      "registrationId": "RAFI-2026-00124",
      "studentName": "Ahmad Rayyan Al-Ghifari",
      "nickname": "Rayyan",
      "nik": "3273012304190001",
      "gender": "Laki-laki",
      "birthPlace": "Bandung",
      "birthDate": "2021-04-12",
      "program": "RA Kelompok A",
      "parentName": "Dedi Setiawan",
      "parentPhone": "0812-2345-6789",
      "address": "Alamat simulasi demo — Antapani, Kota Bandung",
      "registrationDate": "2026-03-05",
      "status": "Diterima",
      "statusNote": "Selamat! Seluruh berkas administrasi dan observasi telah memenuhi syarat. Silakan mengunduh surat kelulusan dan melakukan daftar ulang."
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "totalPages": 1
  }
}
```

### `GET /api/v1/admin/applicants/:id`
- **Auth:** Bearer (`admin`, `panitia`)
- **Params:** `:id` dapat berupa `registration_no` (contoh `RAFI-2026-00124`) atau numeric `id`.
- **Response `200 OK`:** Detail lengkap pendaftar termasuk `fatherName`, `motherName`, `parentJob`, `address`, dan array `documents` (`type`, `name`, `fileName`, `verificationStatus`, `status`, `remarks`, `verifiedAt`).

### `PATCH /api/v1/admin/applicants/:id/status`
- **Auth:** Bearer (`admin`, `panitia`)
- **Request Body:**
```json
{
  "status": "Diterima",
  "statusNote": "Seluruh berkas administrasi lengkap dan hasil observasi dinyatakan lolos."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status pendaftar berhasil diperbarui.",
  "data": {
    "id": "RAFI-2026-00125",
    "previousStatus": "Diproses",
    "status": "Diterima",
    "statusNote": "Seluruh berkas administrasi lengkap dan hasil observasi dinyatakan lolos.",
    "verifiedAt": "2026-12-25T14:40:00.000Z"
  },
  "meta": null
}
```

### `PATCH /api/v1/admin/applicants/:id/documents/:docType`
- **Auth:** Bearer (`admin`, `panitia`)
- **Params:** `:docType` ∈ `{kk, akta, foto}`
- **Request Body:**
```json
{
  "verificationStatus": "Lengkap & Terverifikasi",
  "remarks": "Salinan akta sudah jelas dan terbaca."
}
```
- **Nilai valid `verificationStatus`:** `'Sedang Ditinjau'`, `'Lengkap & Terverifikasi'`, `'Perlu Perbaikan (Buram)'`.
- **Response `200 OK`:** Objek dokumen terbarui.

### `GET /api/v1/admin/applicants/:id/history`
- **Auth:** Bearer (`admin`, `panitia`)
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Riwayat perubahan status berhasil diambil.",
  "data": [
    {
      "id": 3,
      "previousStatus": "Diproses",
      "newStatus": "Diterima",
      "changeNote": "Selamat! Seluruh berkas administrasi dan observasi telah memenuhi syarat. Silakan mengunduh surat kelulusan dan melakukan daftar ulang.",
      "changedBy": "Administrator PPDB",
      "changedAt": "2026-03-10T10:30:00.000Z"
    }
  ],
  "meta": null
}
```

### `DELETE /api/v1/admin/applicants/:id`
- **Auth:** Bearer (`admin` **only**)
- **Response `200 OK`:** `{ "id": "RAFI-2026-00126", "deleted": true }`.
- **Error:** `403 FORBIDDEN` (jika role `panitia`), `404 APPLICANT_NOT_FOUND`.

### `GET /api/v1/admin/reports/applicants/export`
- **Auth:** Bearer (`admin`, `panitia`)
- **Query Params:** `status`, `program`, `search` (opsional)
- **Response `200 OK`:**
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="PPDB_RA_Fithrah_Insani_2026-12-25.csv"`
  - Diawali UTF-8 BOM (`\uFEFF`) dan nilai sel diamankan dari formula injection CSV.

---

## 10. G. Admin Master Data & Settings (Admin Only)

Seluruh endpoint di grup ini **wajib** `authorizeRoles('admin')`. Role `panitia` menerima `403 FORBIDDEN`.

### `PUT /api/v1/admin/institution`
- **Request Body** (field opsional/parsial):
```json
{
  "hours": "Senin – Jumat, 08.00 – 14.30 WIB",
  "period": "Gelombang I: 1 Maret – 30 April 2026",
  "phone": "0812-3456-7890",
  "email": "ppdb@rafithrahinsani.sch.id"
}
```
- **Response `200 OK`:** `{ "institution": { ... }, "hero": { ... } }`.

### `PATCH /api/v1/admin/programs/:id`
- **Request Body:**
```json
{
  "quotaCapacity": 20,
  "ratio": "1 Guru : 7 Murid"
}
```
- **Response `200 OK`:** Objek `program` terbarui (otomatis menyelaraskan `quota_label`, mis. `"20 Santri"` bila `quota` tidak dikirim eksplisit).

### `PUT /api/v1/admin/schedules/:id`
- **Request Body:**
```json
{
  "stage": "Pendaftaran Online Gelombang I",
  "date": "1 Maret – 30 April 2026",
  "status": "Sedang Berlangsung"
}
```
- **Response `200 OK`:** Objek `schedule` terbarui.

### `PUT /api/v1/admin/settings/:key`
- **Request Body:**
```json
{
  "value": true
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Pengaturan PPDB berhasil diperbarui.",
  "data": {
    "key": "registration_open",
    "value": "true",
    "valueType": "boolean"
  },
  "meta": null
}
```

---

## 11. H. WhatsApp Gateway (Fonnte)

Seluruh endpoint di grup ini membutuhkan Bearer JWT (`admin`, `panitia`). Token `FONNTE_TOKEN` dibaca **hanya** dari `.env` server.

### `GET /api/v1/admin/whatsapp/device`
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status perangkat WhatsApp Fonnte berhasil diambil.",
  "data": {
    "connected": true,
    "deviceStatus": "connect",
    "device": "6281234567890",
    "name": "PPDB RA Fithrah Insani",
    "package": "Free",
    "quota": 1000,
    "expired": "31 Dec 2026",
    "messagesSent": 0
  },
  "meta": null
}
```
- **Error:** `503 WHATSAPP_NOT_CONFIGURED` jika `FONNTE_TOKEN` belum diatur.

### `POST /api/v1/admin/whatsapp/send`
- **Request Body:**
```json
{
  "target": "081234567890",
  "message": "Assalamu'alaikum Wr. Wb. Ini pesan uji coba dari Backend PPDB RA. Fithrah Insani melalui Fonnte."
}
```
- **Response `200 OK`:** Status hasil kirim gateway beserta `logId` dari tabel `whatsapp_logs`.

### `POST /api/v1/admin/applicants/:id/notify-whatsapp`
- **Request Body:**
```json
{
  "message": ""
}
```
- **Perilaku:** Jika `message` kosong, backend membentuk template pesan otomatis berdasarkan `student_name`, `registration_no`, `applicant_status`, dan `status_note` pendaftar, lalu mengirimkannya ke `parent_phone` dan menyimpan log di `whatsapp_logs`.
- **Response `200 OK`:** `{ "applicantId": "RAFI-2026-00124", "target": "0812-2345-6789", "sent": true, "logId": 1 }`.
