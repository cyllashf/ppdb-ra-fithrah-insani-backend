// src/services/registrationService.js
const AppError = require('../utils/AppError');
const { withTransaction } = require('../config/database');
const applicantRepository = require('../repositories/applicantRepository');
const {
  cleanupUploadedFiles,
  sanitizeOriginalFileName,
  toRelativeStoragePath,
  validateFileSignature,
} = require('../middleware/uploadMiddleware');
const {
  GENDERS,
  DOC_TYPES,
  DOC_LABELS,
  isValidNik,
  isValidIndonesianPhone,
  isValidIsoDate,
  isAllowedDocumentFileName,
} = require('../utils/validators');

function parseBooleanInput(value) {
  if (value === true) return true;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'on';
  }
  return false;
}

function validateAndPrepareDocuments(payload = {}, uploadedFiles = null, { isMultipart = false } = {}) {
  const errors = {};
  const documents = [];

  if (isMultipart) {
    for (const docType of DOC_TYPES) {
      const fileList = uploadedFiles && Array.isArray(uploadedFiles[docType]) ? uploadedFiles[docType] : [];
      const file = fileList[0];

      if (!file) {
        errors[docType] = `${DOC_LABELS[docType]} wajib diunggah (PDF, JPG, atau PNG).`;
        continue;
      }

      if (!validateFileSignature(file)) {
        errors[docType] = `Isi file ${DOC_LABELS[docType]} tidak sesuai dengan format PDF, JPG, atau PNG yang valid.`;
        continue;
      }

      documents.push({
        docType,
        docLabel: DOC_LABELS[docType],
        fileName: sanitizeOriginalFileName(file.originalname),
        filePath: toRelativeStoragePath(file.path),
        mimeType: file.mimetype || null,
        fileSize: file.size ?? null,
        verificationStatus: 'Sedang Ditinjau',
      });
    }
  } else {
    for (const docType of DOC_TYPES) {
      const rawName = typeof payload[docType] === 'string' ? payload[docType].trim() : '';
      if (!rawName) {
        errors[docType] = `${DOC_LABELS[docType]} wajib diisi.`;
        continue;
      }
      if (!isAllowedDocumentFileName(rawName)) {
        errors[docType] = `Format ${DOC_LABELS[docType]} harus PDF, JPG, atau PNG.`;
        continue;
      }

      documents.push({
        docType,
        docLabel: DOC_LABELS[docType],
        fileName: sanitizeOriginalFileName(rawName),
        filePath: null,
        mimeType: null,
        fileSize: null,
        verificationStatus: 'Sedang Ditinjau',
      });
    }
  }

  return { documents, documentErrors: errors };
}

function validateRegistrationPayload(payload = {}, uploadedFiles = null, options = {}) {
  const errors = {};

  const studentName = typeof payload.studentName === 'string' ? payload.studentName.trim() : '';
  const nickname = typeof payload.nickname === 'string' ? payload.nickname.trim() : '';
  const nik = typeof payload.nik === 'string' ? payload.nik.trim() : '';
  const gender = typeof payload.gender === 'string' ? payload.gender.trim() : '';
  const birthPlace = typeof payload.birthPlace === 'string' ? payload.birthPlace.trim() : '';
  const birthDate = typeof payload.birthDate === 'string' ? payload.birthDate.trim() : '';
  const program = typeof payload.program === 'string' ? payload.program.trim() : '';
  const fatherName = typeof payload.fatherName === 'string' ? payload.fatherName.trim() : '';
  const motherName = typeof payload.motherName === 'string' ? payload.motherName.trim() : '';
  const parentPhone = typeof payload.parentPhone === 'string' ? payload.parentPhone.trim() : '';
  const parentJob = typeof payload.parentJob === 'string' ? payload.parentJob.trim() : '';
  const address = typeof payload.address === 'string' ? payload.address.trim() : '';
  const agreeTerms = parseBooleanInput(payload.agreeTerms);

  if (!studentName) errors.studentName = 'Nama lengkap calon santri wajib diisi sesuai Akta.';
  if (!nickname) errors.nickname = 'Nama panggilan calon santri wajib diisi.';
  if (!nik) {
    errors.nik = 'NIK calon santri wajib diisi.';
  } else if (!isValidNik(nik)) {
    errors.nik = 'NIK harus terdiri dari 16 digit angka.';
  }
  if (!GENDERS.includes(gender)) {
    errors.gender = `Jenis kelamin harus salah satu dari: ${GENDERS.join(', ')}.`;
  }
  if (!birthPlace) errors.birthPlace = 'Tempat lahir wajib diisi.';
  if (!isValidIsoDate(birthDate)) errors.birthDate = 'Format tanggal lahir harus YYYY-MM-DD.';
  if (!program) errors.program = 'Program kelas tujuan wajib dipilih.';
  if (!fatherName && !motherName) {
    errors.fatherName = 'Nama orang tua/wali wajib diisi sekurang-kurangnya salah satu.';
  }
  if (!parentPhone) {
    errors.parentPhone = 'Nomor WhatsApp / HP aktif wajib diisi.';
  } else if (!isValidIndonesianPhone(parentPhone)) {
    errors.parentPhone = 'Format nomor telepon tidak valid (contoh: 081234567890).';
  }
  if (!address) errors.address = 'Alamat domisili lengkap wajib diisi.';
  if (!agreeTerms) {
    errors.agreeTerms = 'Anda wajib mencentang persetujuan kebenaran data.';
  }

  const { documents, documentErrors } = validateAndPrepareDocuments(payload, uploadedFiles, options);
  Object.assign(errors, documentErrors);

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi data pendaftaran gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  return {
    studentName,
    nickname,
    nik,
    gender,
    birthPlace,
    birthDate,
    program,
    fatherName,
    motherName,
    parentName: fatherName || motherName,
    parentPhone,
    parentJob,
    homeAddress: address,
    documents,
    agreeTerms,
  };
}

/**
 * Mengirim formulir pendaftaran santri baru secara atomik (transaksi SQL)
 * beserta unggahan tiga dokumen wajib: berkas_kk, berkas_ktp_orang_tua, berkas_akta_kelahiran.
 */
async function submitRegistration(payload, uploadedFiles = null, options = {}) {
  try {
    const regOpenVal = await applicantRepository.getSettingValue('registration_open');
    if (regOpenVal !== null && String(regOpenVal).toLowerCase() === 'false') {
      throw new AppError('Formulir pendaftaran online saat ini sedang ditutup.', {
        statusCode: 403,
        errorCode: 'REGISTRATION_CLOSED',
      });
    }

    const data = validateRegistrationPayload(payload, uploadedFiles, options);

    const programRow = await applicantRepository.findProgramByNameOrCode(data.program);
    if (!programRow) {
      throw new AppError('Program kelas yang dipilih tidak tersedia.', {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
        errors: { program: `Program '${data.program}' tidak ditemukan.` },
      });
    }

    const duplicateNik = await applicantRepository.findByNik(data.nik);
    if (duplicateNik) {
      throw new AppError('NIK calon santri sudah terdaftar sebelumnya.', {
        statusCode: 409,
        errorCode: 'DUPLICATE_NIK',
        errors: { nik: 'NIK ini sudah terdaftar dalam sistem PPDB.' },
      });
    }

    // Tanggal daftar mengikuti WIB, bukan UTC.
    const todayIso = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const initialNote = 'Formulir pendaftaran telah diterima sistem. Menunggu verifikasi berkas oleh panitia.';

    return await withTransaction(async (conn) => {
      const academicYear = (await applicantRepository.getSettingValue('academic_year_active', conn)) || '2026/2027';
      const prefixCode = (await applicantRepository.getSettingValue('registration_prefix', conn)) || 'RAFI-2026';

      const registrationNo = await applicantRepository.nextRegistrationNumber(
        { academicYear, prefixCode },
        conn
      );

      const applicantDbId = await applicantRepository.insertApplicant(
        {
          registrationNo,
          studentName: data.studentName,
          nickname: data.nickname,
          nik: data.nik,
          gender: data.gender,
          birthPlace: data.birthPlace,
          birthDate: data.birthDate,
          programClassId: programRow.id,
          programName: programRow.program_name,
          fatherName: data.fatherName,
          motherName: data.motherName,
          parentName: data.parentName,
          parentPhone: data.parentPhone,
          parentJob: data.parentJob,
          homeAddress: data.homeAddress,
          agreeTerms: data.agreeTerms,
          registrationDate: todayIso,
          applicantStatus: 'Menunggu',
          statusNote: initialNote,
        },
        conn
      );

      await applicantRepository.insertDocuments(applicantDbId, data.documents, conn);

      await applicantRepository.insertStatusHistory(
        {
          applicantId: applicantDbId,
          previousStatus: null,
          newStatus: 'Menunggu',
          changeNote: initialNote,
          changedByUserId: null,
          changedByName: 'Sistem',
        },
        conn
      );

      return {
        id: registrationNo,
        registrationId: registrationNo,
        date: todayIso,
        status: 'Menunggu',
        studentName: data.studentName,
        nickname: data.nickname,
        nik: data.nik,
        program: programRow.program_name,
        parentPhone: data.parentPhone,
        documents: data.documents.map((doc) => ({
          type: doc.docType,
          name: doc.docLabel,
          fileName: doc.fileName,
          mimeType: doc.mimeType,
          fileSize: doc.fileSize,
          status: doc.verificationStatus,
        })),
      };
    });
  } catch (err) {
    cleanupUploadedFiles(uploadedFiles);
    if (err && err.code === 'ER_DUP_ENTRY' && String(err.message || '').includes('uq_applicants_nik')) {
      throw new AppError('NIK calon santri sudah terdaftar sebelumnya.', {
        statusCode: 409,
        errorCode: 'DUPLICATE_NIK',
        errors: { nik: 'NIK ini sudah terdaftar dalam sistem PPDB.' },
      });
    }
    throw err;
  }
}

module.exports = {
  submitRegistration,
};
