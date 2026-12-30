// src/middleware/errorHandler.js
const env = require('../config/env');
const multer = require('multer');
const { sendError } = require('../utils/response');
const { MAX_DOCUMENT_FILE_SIZE_BYTES } = require('../utils/validators');

const DB_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
]);

/**
 * Handler untuk route yang tidak ditemukan (404).
 */
function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
    errorCode: 'NOT_FOUND',
  });
}

/**
 * Global error handler terpusat.
 */
function globalErrorHandler(err, req, res, _next) {
  // Error operasional yang dibuat eksplisit via AppError
  if (err && err.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errorCode: err.errorCode,
      errors: err.errors,
    });
  }

  // Error upload file (Multer)
  if (err instanceof multer.MulterError) {
    const fieldName = err.field || 'file';
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(MAX_DOCUMENT_FILE_SIZE_BYTES / (1024 * 1024));
      return sendError(res, {
        statusCode: 422,
        message: `Ukuran file terlalu besar. Maksimal ${maxMb} MB per dokumen.`,
        errorCode: 'VALIDATION_ERROR',
        errors: {
          [fieldName]: `Ukuran file maksimal ${maxMb} MB.`,
        },
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return sendError(res, {
        statusCode: 422,
        message: `Field file '${fieldName}' tidak dikenali atau melebihi batas unggahan.`,
        errorCode: 'VALIDATION_ERROR',
        errors: {
          [fieldName]: 'Gunakan field berkas_kk, berkas_ktp_orang_tua, dan berkas_akta_kelahiran (masing-masing 1 file).',
        },
      });
    }
    return sendError(res, {
      statusCode: 400,
      message: 'Terjadi kesalahan saat mengunggah dokumen.',
      errorCode: 'UPLOAD_ERROR',
    });
  }

  // Body JSON tidak valid (SyntaxError dari express.json())
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada body permintaan tidak valid.',
      errorCode: 'BAD_REQUEST',
    });
  }

  // Pemetaan error umum MySQL2
  if (err && err.code) {
    if (err.code === 'ER_DUP_ENTRY') {
      return sendError(res, {
        statusCode: 409,
        message: 'Data yang dikirim sudah terdaftar (konflik duplikasi).',
        errorCode: 'DUPLICATE_ENTRY',
      });
    }

    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return sendError(res, {
        statusCode: 400,
        message: 'Referensi data terkait tidak ditemukan.',
        errorCode: 'INVALID_REFERENCE',
      });
    }

    if (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_TRUNCATED_WRONG_VALUE') {
      return sendError(res, {
        statusCode: 400,
        message: 'Struktur atau nilai data yang dikirim tidak sesuai skema.',
        errorCode: 'BAD_REQUEST',
      });
    }

    if (DB_UNAVAILABLE_CODES.has(err.code)) {
      return sendError(res, {
        statusCode: 503,
        message: 'Layanan database sedang tidak tersedia.',
        errorCode: 'DB_UNAVAILABLE',
      });
    }
  }

  // Error tak terduga
  console.error('[UNHANDLED_ERROR]', {
    method: req.method,
    path: req.originalUrl,
    name: err?.name,
    message: err?.message,
    ...(env.isProduction ? {} : { stack: err?.stack }),
  });

  return sendError(res, {
    statusCode: 500,
    message: 'Terjadi kesalahan internal pada server.',
    errorCode: 'INTERNAL_ERROR',
    extraMeta: env.isProduction ? null : { detail: err?.message },
  });
}

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
