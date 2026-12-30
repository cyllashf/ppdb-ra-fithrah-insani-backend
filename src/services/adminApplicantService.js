// src/services/adminApplicantService.js
const fs = require('fs');
const AppError = require('../utils/AppError');
const { withTransaction } = require('../config/database');
const applicantRepository = require('../repositories/applicantRepository');
const { buildCsv } = require('../utils/csvHelper');
const {
  resolveSafeUploadPath,
  deleteFileIfExists,
  cleanupUploadedFiles,
  sanitizeOriginalFileName,
  toRelativeStoragePath,
  validateFileSignature,
} = require('../middleware/uploadMiddleware');
const {
  APPLICANT_STATUSES,
  DOC_TYPES,
  DOC_LABELS,
  DOC_VERIFICATION_STATUSES,
  formatDateOnly,
  normalizePositiveInt,
} = require('../utils/validators');

function mapApplicantSummaryRow(row) {
  return {
    id: row.registration_no,
    registrationId: row.registration_no,
    studentName: row.student_name,
    nickname: row.nickname,
    nik: row.nik,
    gender: row.gender,
    birthPlace: row.birth_place,
    birthDate: formatDateOnly(row.birth_date),
    program: row.program_name,
    fatherName: row.father_name,
    motherName: row.mother_name,
    parentName: row.parent_name,
    parentPhone: row.parent_phone,
    parentJob: row.parent_job,
    address: row.home_address,
    registrationDate: formatDateOnly(row.registration_date),
    status: row.applicant_status,
    statusNote: row.status_note || '',
  };
}

function mapDocumentRow(docRow, registrationNo = null) {
  const safePath = docRow.file_path ? resolveSafeUploadPath(docRow.file_path) : null;
  const hasFile = Boolean(safePath && fs.existsSync(safePath));
  const encodedId = registrationNo ? encodeURIComponent(registrationNo) : null;
  const baseUrl =
    encodedId ? `/api/v1/admin/applicants/${encodedId}/documents/${docRow.doc_type}/file` : null;

  return {
    id: docRow.id,
    type: docRow.doc_type,
    name: docRow.doc_label,
    fileName: docRow.file_name || '',
    filePath: docRow.file_path || null,
    mimeType: docRow.mime_type || null,
    fileSize: docRow.file_size !== null && docRow.file_size !== undefined ? Number(docRow.file_size) : null,
    hasFile,
    fileUrl: hasFile ? baseUrl : null,
    downloadUrl: hasFile && baseUrl ? `${baseUrl}?download=1` : null,
    status: docRow.verification_status,
    verificationStatus: docRow.verification_status,
    remarks: docRow.remarks ?? null,
    verifiedAt: docRow.verified_at ? new Date(docRow.verified_at).toISOString() : null,
  };
}

function mapHistoryRow(row) {
  return {
    id: row.id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changeNote: row.change_note || '',
    changedBy: row.changed_by_name || 'Sistem',
    changedAt: row.changed_at ? new Date(row.changed_at).toISOString() : null,
  };
}

/**
 * Menghitung statistik ringkasan dashboard admin & rincian kuota per program kelas.
 */
async function getDashboardSummary() {
  const [statsRow, programRows] = await Promise.all([
    applicantRepository.getDashboardStats(),
    applicantRepository.getProgramBreakdown(),
  ]);

  const stats = {
    totalCount: Number(statsRow.total_count || 0),
    waitingCount: Number(statsRow.waiting_count || 0),
    repairCount: Number(statsRow.repair_count || 0),
    acceptedCount: Number(statsRow.accepted_count || 0),
    rejectedCount: Number(statsRow.rejected_count || 0),
  };

  const programBreakdown = programRows.map((row) => {
    const quotaCapacity = Number(row.quota_capacity || 0);
    const registeredCount = Number(row.registered_count || 0);
    const acceptedCount = Number(row.accepted_count || 0);
    return {
      id: row.id,
      code: row.program_code,
      name: row.program_name,
      quotaCapacity,
      registeredCount,
      acceptedCount,
      remainingQuota: Math.max(0, quotaCapacity - acceptedCount),
    };
  });

  return {
    stats,
    programBreakdown,
  };
}

async function listApplicants(query = {}) {
  const page = normalizePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = normalizePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const status = typeof query.status === 'string' ? query.status.trim() : 'Semua';
  const program = typeof query.program === 'string' ? query.program.trim() : 'Semua';
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const { rows, total } = await applicantRepository.listApplicants({
    status,
    program,
    search,
    page,
    limit,
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: rows.map(mapApplicantSummaryRow),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

async function getApplicantDetail(identifier) {
  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const documents = await applicantRepository.findDocumentsByApplicantId(applicant.id);

  return {
    ...mapApplicantSummaryRow(applicant),
    documents: documents.map((doc) => mapDocumentRow(doc, applicant.registration_no)),
    verifiedAt: applicant.verified_at ? new Date(applicant.verified_at).toISOString() : null,
  };
}

async function updateApplicantStatus(identifier, payload = {}, actorUser = {}) {
  const newStatus = typeof payload.status === 'string' ? payload.status.trim() : '';
  const statusNote = payload.statusNote === undefined ? undefined : String(payload.statusNote || '').trim();

  if (!APPLICANT_STATUSES.includes(newStatus)) {
    throw new AppError(`Status pendaftaran tidak valid. Pilih salah satu dari: ${APPLICANT_STATUSES.join(', ')}.`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors: { status: `Status '${newStatus}' tidak valid.` },
    });
  }

  return withTransaction(async (conn) => {
    const existing = await applicantRepository.findByIdOrRegNo(identifier, conn);
    if (!existing) {
      throw new AppError('Data pendaftar tidak ditemukan.', {
        statusCode: 404,
        errorCode: 'APPLICANT_NOT_FOUND',
      });
    }

    const previousStatus = existing.applicant_status;
    const effectiveNote = statusNote !== undefined ? statusNote : existing.status_note || '';

    const updated = await applicantRepository.updateApplicantStatus(
      {
        applicantDbId: existing.id,
        newStatus,
        statusNote: effectiveNote,
        verifiedByUserId: actorUser.id ?? null,
      },
      conn
    );

    await applicantRepository.insertStatusHistory(
      {
        applicantId: existing.id,
        previousStatus,
        newStatus,
        changeNote: effectiveNote || `Status diperbarui dari ${previousStatus} ke ${newStatus}.`,
        changedByUserId: actorUser.id ?? null,
        changedByName: actorUser.fullName || actorUser.username || 'Petugas PPDB',
      },
      conn
    );

    return {
      id: updated.registration_no,
      previousStatus,
      status: updated.applicant_status,
      statusNote: updated.status_note || '',
      verifiedAt: updated.verified_at ? new Date(updated.verified_at).toISOString() : null,
    };
  });
}

async function updateApplicantDocumentStatus(identifier, docTypeParam, payload = {}, actorUser = {}) {
  const docType = typeof docTypeParam === 'string' ? docTypeParam.trim().toLowerCase() : '';
  if (!DOC_TYPES.includes(docType)) {
    throw new AppError(`Jenis dokumen tidak valid. Gunakan salah satu dari: ${DOC_TYPES.join(', ')}.`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors: { docType: `Jenis dokumen '${docType}' tidak dikenal.` },
    });
  }

  const verificationStatus =
    typeof payload.verificationStatus === 'string' ? payload.verificationStatus.trim() : '';
  if (!DOC_VERIFICATION_STATUSES.includes(verificationStatus)) {
    throw new AppError(
      `Status verifikasi dokumen tidak valid. Pilih salah satu dari: ${DOC_VERIFICATION_STATUSES.join(', ')}.`,
      {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { verificationStatus: `Status '${verificationStatus}' tidak valid.` },
      }
    );
  }

  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const remarks = typeof payload.remarks === 'string' ? payload.remarks.trim() || null : null;

  const updatedDoc = await applicantRepository.updateDocumentStatus({
    applicantDbId: applicant.id,
    docType,
    verificationStatus,
    remarks,
    verifiedByUserId: actorUser.id ?? null,
  });

  if (!updatedDoc) {
    throw new AppError('Dokumen pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    });
  }

  return mapDocumentRow(updatedDoc, applicant.registration_no);
}

async function getApplicantDocumentFile(identifier, docTypeParam) {
  const docType = typeof docTypeParam === 'string' ? docTypeParam.trim().toLowerCase() : '';
  if (!DOC_TYPES.includes(docType)) {
    throw new AppError(`Jenis dokumen tidak valid. Gunakan salah satu dari: ${DOC_TYPES.join(', ')}.`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors: { docType: `Jenis dokumen '${docType}' tidak dikenal.` },
    });
  }

  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const doc = await applicantRepository.findDocumentByApplicantAndType(applicant.id, docType);
  if (!doc || !doc.file_path) {
    throw new AppError(`File ${DOC_LABELS[docType]} belum tersedia di server.`, {
      statusCode: 404,
      errorCode: 'DOCUMENT_FILE_NOT_FOUND',
    });
  }

  const absolutePath = resolveSafeUploadPath(doc.file_path);
  if (!absolutePath || !fs.existsSync(absolutePath)) {
    throw new AppError(`File fisik ${DOC_LABELS[docType]} tidak ditemukan pada penyimpanan server.`, {
      statusCode: 404,
      errorCode: 'DOCUMENT_FILE_NOT_FOUND',
    });
  }

  return {
    absolutePath,
    fileName: sanitizeOriginalFileName(doc.file_name || `${docType}`),
    mimeType: doc.mime_type || 'application/octet-stream',
  };
}

async function uploadApplicantDocumentFile(identifier, docTypeParam, file, payload = {}) {
  try {
    const docType = typeof docTypeParam === 'string' ? docTypeParam.trim().toLowerCase() : '';
    if (!DOC_TYPES.includes(docType)) {
      throw new AppError(`Jenis dokumen tidak valid. Gunakan salah satu dari: ${DOC_TYPES.join(', ')}.`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { docType: `Jenis dokumen '${docType}' tidak dikenal.` },
      });
    }

    if (!file) {
      throw new AppError(`File ${DOC_LABELS[docType]} wajib diunggah (PDF, JPG, atau PNG).`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { file: 'File dokumen wajib diunggah.' },
      });
    }

    if (!validateFileSignature(file)) {
      throw new AppError(`Isi file ${DOC_LABELS[docType]} tidak sesuai dengan format PDF, JPG, atau PNG yang valid.`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { file: 'Format isi file harus PDF, JPG, atau PNG yang valid.' },
      });
    }

    const applicant = await applicantRepository.findByIdOrRegNo(identifier);
    if (!applicant) {
      throw new AppError('Data pendaftar tidak ditemukan.', {
        statusCode: 404,
        errorCode: 'APPLICANT_NOT_FOUND',
      });
    }

    const existingDoc = await applicantRepository.findDocumentByApplicantAndType(applicant.id, docType);
    const remarks = typeof payload?.remarks === 'string' ? payload.remarks.trim() || null : null;

    const updatedDoc = await applicantRepository.upsertDocumentFile({
      applicantDbId: applicant.id,
      docType,
      docLabel: DOC_LABELS[docType],
      fileName: sanitizeOriginalFileName(file.originalname),
      filePath: toRelativeStoragePath(file.path),
      mimeType: file.mimetype || null,
      fileSize: file.size ?? null,
      remarks,
    });

    if (existingDoc?.file_path && existingDoc.file_path !== updatedDoc.file_path) {
      deleteFileIfExists(existingDoc.file_path);
    }

    return mapDocumentRow(updatedDoc, applicant.registration_no);
  } catch (err) {
    cleanupUploadedFiles(file);
    throw err;
  }
}

async function getApplicantHistory(identifier) {
  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const historyRows = await applicantRepository.getStatusHistory(applicant.id);
  return historyRows.map(mapHistoryRow);
}

async function deleteApplicant(identifier) {
  const applicant = await applicantRepository.findByIdOrRegNo(identifier);
  if (!applicant) {
    throw new AppError('Data pendaftar tidak ditemukan.', {
      statusCode: 404,
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const documents = await applicantRepository.findDocumentsByApplicantId(applicant.id);
  await applicantRepository.deleteApplicantById(applicant.id);
  for (const doc of documents) {
    if (doc.file_path) {
      deleteFileIfExists(doc.file_path);
    }
  }
  return {
    id: applicant.registration_no,
    deleted: true,
  };
}

async function exportApplicantsCsv(query = {}) {
  const status = typeof query.status === 'string' ? query.status.trim() : 'Semua';
  const program = typeof query.program === 'string' ? query.program.trim() : 'Semua';
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const rows = await applicantRepository.listAllApplicantsForExport({ status, program, search });

  const headers = [
    'No. Pendaftaran',
    'Tanggal Daftar',
    'Nama Lengkap',
    'Nama Panggilan',
    'NIK',
    'Jenis Kelamin',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Program Kelas',
    'Nama Ayah',
    'Nama Ibu',
    'Orang Tua / Wali',
    'No. HP / WA',
    'Pekerjaan Orang Tua',
    'Alamat Domisili',
    'Status Pendaftaran',
    'Catatan Panitia',
  ];

  const dataRows = rows.map((row) => [
    row.registration_no,
    formatDateOnly(row.registration_date),
    row.student_name,
    row.nickname,
    row.nik,
    row.gender,
    row.birth_place,
    formatDateOnly(row.birth_date),
    row.program_name,
    row.father_name,
    row.mother_name,
    row.parent_name,
    row.parent_phone,
    row.parent_job,
    row.home_address,
    row.applicant_status,
    row.status_note || '',
  ]);

  const dateStamp = new Date().toISOString().slice(0, 10);
  return {
    filename: `PPDB_RA_Fithrah_Insani_${dateStamp}.csv`,
    csv: buildCsv({ headers, rows: dataRows }),
  };
}

module.exports = {
  getDashboardSummary,
  listApplicants,
  getApplicantDetail,
  updateApplicantStatus,
  updateApplicantDocumentStatus,
  getApplicantDocumentFile,
  uploadApplicantDocumentFile,
  getApplicantHistory,
  deleteApplicant,
  exportApplicantsCsv,
};
