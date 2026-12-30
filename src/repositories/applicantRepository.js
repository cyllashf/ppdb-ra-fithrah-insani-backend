// src/repositories/applicantRepository.js
const { pool } = require('../config/database');

const getExecutor = (conn) => conn || pool;

const APPLICANT_SELECT = `
  SELECT
    a.id,
    a.registration_no,
    a.student_name,
    a.nickname,
    a.nik,
    a.gender,
    a.birth_place,
    a.birth_date,
    a.program_class_id,
    a.program_name,
    a.father_name,
    a.mother_name,
    a.parent_name,
    a.parent_phone,
    a.parent_job,
    a.home_address,
    a.agree_terms,
    a.registration_date,
    a.applicant_status,
    a.status_note,
    a.verified_by_user_id,
    a.verified_at,
    a.created_at,
    a.updated_at,
    pc.program_code
  FROM applicants a
  LEFT JOIN program_classes pc ON pc.id = a.program_class_id
`;

/**
 * Membangun klausa WHERE terparameterisasi untuk filter list & ekspor CSV.
 */
function buildApplicantFilterClauses({ status, program, search } = {}) {
  const conditions = [];
  const params = [];

  const cleanStatus = typeof status === 'string' ? status.trim() : '';
  if (cleanStatus && cleanStatus !== 'Semua') {
    if (cleanStatus === 'Menunggu') {
      // Sesuai label UI dashboard: "Menunggu / Diproses"
      conditions.push("a.applicant_status IN ('Menunggu', 'Diproses')");
    } else {
      conditions.push('a.applicant_status = ?');
      params.push(cleanStatus);
    }
  }

  const cleanProgram = typeof program === 'string' ? program.trim() : '';
  if (cleanProgram && cleanProgram !== 'Semua') {
    conditions.push('(pc.program_code = ? OR a.program_name = ?)');
    params.push(cleanProgram, cleanProgram);
  }

  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  if (cleanSearch) {
    const likePattern = `%${cleanSearch}%`;
    conditions.push(
      '(a.registration_no LIKE ? OR a.student_name LIKE ? OR a.nickname LIKE ? OR a.parent_name LIKE ? OR a.parent_phone LIKE ? OR a.nik LIKE ?)'
    );
    params.push(likePattern, likePattern, likePattern, likePattern, likePattern, likePattern);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
}

/**
 * Mengambil agregat jumlah pendaftar berdasarkan status untuk kartu statistik dashboard.
 * Catatan: waitingCount menggabungkan status 'Menunggu' dan 'Diproses'.
 */
async function getDashboardStats() {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS total_count,
       COALESCE(SUM(CASE WHEN applicant_status IN ('Menunggu', 'Diproses') THEN 1 ELSE 0 END), 0) AS waiting_count,
       COALESCE(SUM(CASE WHEN applicant_status = 'Perlu Perbaikan' THEN 1 ELSE 0 END), 0) AS repair_count,
       COALESCE(SUM(CASE WHEN applicant_status = 'Diterima' THEN 1 ELSE 0 END), 0) AS accepted_count,
       COALESCE(SUM(CASE WHEN applicant_status = 'Ditolak' THEN 1 ELSE 0 END), 0) AS rejected_count
     FROM applicants`
  );
  return rows[0] || {
    total_count: 0,
    waiting_count: 0,
    repair_count: 0,
    accepted_count: 0,
    rejected_count: 0,
  };
}

/**
 * Mengambil rincian kapasitas kuota dan jumlah pendaftar per jenjang program kelas.
 */
async function getProgramBreakdown() {
  const [rows] = await pool.execute(
    `SELECT
       pc.id,
       pc.program_code,
       pc.program_name,
       pc.quota_capacity,
       COUNT(a.id) AS registered_count,
       COALESCE(SUM(CASE WHEN a.applicant_status = 'Diterima' THEN 1 ELSE 0 END), 0) AS accepted_count
     FROM program_classes pc
     LEFT JOIN applicants a ON a.program_class_id = pc.id
     WHERE pc.is_active = 1
     GROUP BY pc.id, pc.program_code, pc.program_name, pc.quota_capacity, pc.sort_order
     ORDER BY pc.sort_order ASC, pc.id ASC`
  );
  return rows;
}

async function getSettingValue(settingKey, conn = null) {
  const [rows] = await getExecutor(conn).execute(
    'SELECT setting_value FROM ppdb_settings WHERE setting_key = ? LIMIT 1',
    [settingKey]
  );
  return rows[0] ? rows[0].setting_value : null;
}

async function findProgramByNameOrCode(programInput, conn = null) {
  const [rows] = await getExecutor(conn).execute(
    `SELECT id, program_code, program_name, quota_capacity
     FROM program_classes
     WHERE is_active = 1 AND (program_name = ? OR program_code = ?)
     LIMIT 1`,
    [programInput, programInput]
  );
  return rows[0] || null;
}

async function findByNik(nik, conn = null) {
  const [rows] = await getExecutor(conn).execute(
    'SELECT id, registration_no FROM applicants WHERE nik = ? LIMIT 1',
    [nik]
  );
  return rows[0] || null;
}

/**
 * Mengambil nomor urut pendaftaran berikutnya secara atomik dengan SELECT ... FOR UPDATE.
 * WAJIB dipanggil di dalam koneksi transaksi aktif.
 */
async function nextRegistrationNumber({ academicYear, prefixCode }, conn) {
  await conn.execute(
    `INSERT IGNORE INTO registration_counters (academic_year, prefix_code, last_number)
     VALUES (?, ?, 0)`,
    [academicYear, prefixCode]
  );

  const [rows] = await conn.execute(
    `SELECT id, last_number
     FROM registration_counters
     WHERE academic_year = ? AND prefix_code = ?
     LIMIT 1
     FOR UPDATE`,
    [academicYear, prefixCode]
  );

  const counterRow = rows[0];
  const nextNumber = Number(counterRow.last_number) + 1;

  await conn.execute(
    'UPDATE registration_counters SET last_number = ? WHERE id = ?',
    [nextNumber, counterRow.id]
  );

  return `${prefixCode}-${String(nextNumber).padStart(5, '0')}`;
}

async function insertApplicant(data, conn) {
  const [result] = await conn.execute(
    `INSERT INTO applicants (
       registration_no,
       student_name,
       nickname,
       nik,
       gender,
       birth_place,
       birth_date,
       program_class_id,
       program_name,
       father_name,
       mother_name,
       parent_name,
       parent_phone,
       parent_job,
       home_address,
       agree_terms,
       registration_date,
       applicant_status,
       status_note
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.registrationNo,
      data.studentName,
      data.nickname,
      data.nik,
      data.gender,
      data.birthPlace,
      data.birthDate,
      data.programClassId,
      data.programName,
      data.fatherName,
      data.motherName,
      data.parentName,
      data.parentPhone,
      data.parentJob,
      data.homeAddress,
      data.agreeTerms ? 1 : 0,
      data.registrationDate,
      data.applicantStatus,
      data.statusNote,
    ]
  );
  return result.insertId;
}

async function insertDocuments(applicantId, documents, conn) {
  for (const doc of documents) {
    await conn.execute(
      `INSERT INTO applicant_documents (
         applicant_id,
         doc_type,
         doc_label,
         file_name,
         file_path,
         mime_type,
         file_size,
         verification_status,
         remarks
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        applicantId,
        doc.docType,
        doc.docLabel,
        doc.fileName,
        doc.filePath ?? null,
        doc.mimeType ?? null,
        doc.fileSize ?? null,
        doc.verificationStatus,
        doc.remarks ?? null,
      ]
    );
  }
}

async function insertStatusHistory(entry, conn) {
  const [result] = await getExecutor(conn).execute(
    `INSERT INTO applicant_status_history (
       applicant_id,
       previous_status,
       new_status,
       change_note,
       changed_by_user_id,
       changed_by_name
     ) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      entry.applicantId,
      entry.previousStatus ?? null,
      entry.newStatus,
      entry.changeNote ?? null,
      entry.changedByUserId ?? null,
      entry.changedByName || 'Sistem',
    ]
  );
  return result.insertId;
}

async function findByIdOrRegNo(identifier, conn = null) {
  const raw = String(identifier || '').trim();
  const isNumeric = /^\d+$/.test(raw);
  const exec = getExecutor(conn);

  if (isNumeric) {
    const [rows] = await exec.execute(
      `${APPLICANT_SELECT} WHERE a.id = ? LIMIT 1`,
      [Number.parseInt(raw, 10)]
    );
    return rows[0] || null;
  }

  const [rows] = await exec.execute(
    `${APPLICANT_SELECT} WHERE a.registration_no = ? LIMIT 1`,
    [raw]
  );
  return rows[0] || null;
}

async function findDocumentsByApplicantId(applicantDbId, conn = null) {
  const [rows] = await getExecutor(conn).execute(
    `SELECT
       id,
       applicant_id,
       doc_type,
       doc_label,
       file_name,
       file_path,
       mime_type,
       file_size,
       verification_status,
       remarks,
       verified_by_user_id,
       verified_at,
       updated_at
     FROM applicant_documents
     WHERE applicant_id = ?
     ORDER BY FIELD(doc_type, 'berkas_kk', 'berkas_ktp_orang_tua', 'berkas_akta_kelahiran'), id ASC`,
    [applicantDbId]
  );
  return rows;
}

async function findDocumentByApplicantAndType(applicantDbId, docType, conn = null) {
  const [rows] = await getExecutor(conn).execute(
    `SELECT
       id,
       applicant_id,
       doc_type,
       doc_label,
       file_name,
       file_path,
       mime_type,
       file_size,
       verification_status,
       remarks,
       verified_by_user_id,
       verified_at,
       updated_at
     FROM applicant_documents
     WHERE applicant_id = ? AND doc_type = ?
     LIMIT 1`,
    [applicantDbId, docType]
  );
  return rows[0] || null;
}

async function listApplicants({ status, program, search, page = 1, limit = 20 }) {
  const { whereSql, params } = buildApplicantFilterClauses({ status, program, search });
  const offset = (page - 1) * limit;

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM applicants a
     LEFT JOIN program_classes pc ON pc.id = a.program_class_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.execute(
    `${APPLICANT_SELECT}
     ${whereSql}
     ORDER BY a.registration_date DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  );

  return { rows, total };
}

async function listAllApplicantsForExport({ status, program, search }) {
  const { whereSql, params } = buildApplicantFilterClauses({ status, program, search });

  const [rows] = await pool.execute(
    `${APPLICANT_SELECT}
     ${whereSql}
     ORDER BY a.registration_date DESC, a.id DESC`,
    params
  );
  return rows;
}

async function updateApplicantStatus({ applicantDbId, newStatus, statusNote, verifiedByUserId }, conn) {
  await getExecutor(conn).execute(
    `UPDATE applicants
     SET
       applicant_status = ?,
       status_note = ?,
       verified_by_user_id = ?,
       verified_at = NOW()
     WHERE id = ?`,
    [newStatus, statusNote ?? null, verifiedByUserId ?? null, applicantDbId]
  );
  return findByIdOrRegNo(applicantDbId, conn);
}

async function updateDocumentStatus({ applicantDbId, docType, verificationStatus, remarks, verifiedByUserId }) {
  await pool.execute(
    `UPDATE applicant_documents
     SET
       verification_status = ?,
       remarks = ?,
       verified_by_user_id = ?,
       verified_at = NOW()
     WHERE applicant_id = ? AND doc_type = ?`,
    [verificationStatus, remarks ?? null, verifiedByUserId ?? null, applicantDbId, docType]
  );

  return findDocumentByApplicantAndType(applicantDbId, docType);
}

async function upsertDocumentFile({
  applicantDbId,
  docType,
  docLabel,
  fileName,
  filePath,
  mimeType,
  fileSize,
  remarks = null,
}) {
  await pool.execute(
    `INSERT INTO applicant_documents (
       applicant_id,
       doc_type,
       doc_label,
       file_name,
       file_path,
       mime_type,
       file_size,
       verification_status,
       remarks
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Sedang Ditinjau', ?)
     ON DUPLICATE KEY UPDATE
       doc_label = VALUES(doc_label),
       file_name = VALUES(file_name),
       file_path = VALUES(file_path),
       mime_type = VALUES(mime_type),
       file_size = VALUES(file_size),
       verification_status = 'Sedang Ditinjau',
       remarks = VALUES(remarks),
       verified_by_user_id = NULL,
       verified_at = NULL`,
    [applicantDbId, docType, docLabel, fileName, filePath, mimeType, fileSize, remarks]
  );
  return findDocumentByApplicantAndType(applicantDbId, docType);
}

async function getStatusHistory(applicantDbId) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       applicant_id,
       previous_status,
       new_status,
       change_note,
       changed_by_user_id,
       changed_by_name,
       changed_at
     FROM applicant_status_history
     WHERE applicant_id = ?
     ORDER BY changed_at DESC, id DESC`,
    [applicantDbId]
  );
  return rows;
}

async function deleteApplicantById(applicantDbId) {
  const [result] = await pool.execute(
    'DELETE FROM applicants WHERE id = ?',
    [applicantDbId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getDashboardStats,
  getProgramBreakdown,
  getSettingValue,
  findProgramByNameOrCode,
  findByNik,
  nextRegistrationNumber,
  insertApplicant,
  insertDocuments,
  insertStatusHistory,
  findByIdOrRegNo,
  findDocumentsByApplicantId,
  findDocumentByApplicantAndType,
  listApplicants,
  listAllApplicantsForExport,
  updateApplicantStatus,
  updateDocumentStatus,
  upsertDocumentFile,
  getStatusHistory,
  deleteApplicantById,
};
