// src/utils/response.js
/**
 * Mengirim respons sukses JSON sesuai envelope standar SOT:
 * { success, message, data, meta }
 */
function sendSuccess(res, { statusCode = 200, message = 'Permintaan berhasil.', data = null, meta = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Mengirim respons error JSON sesuai envelope standar SOT:
 * { success, message, data, meta }
 */
function sendError(
  res,
  { statusCode = 500, message = 'Terjadi kesalahan pada server.', data = null, errorCode = 'INTERNAL_ERROR', errors = null, extraMeta = null } = {}
) {
  const meta = {
    ...(extraMeta && typeof extraMeta === 'object' ? extraMeta : {}),
    errorCode,
  };

  if (errors) {
    meta.errors = errors;
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data,
    meta,
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
