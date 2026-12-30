// src/utils/AppError.js
class AppError extends Error {
  /**
   * @param {string} message - Pesan error ramah pengguna (Bahasa Indonesia).
   * @param {object} [options]
   * @param {number} [options.statusCode=500]
   * @param {string} [options.errorCode='INTERNAL_ERROR']
   * @param {object|null} [options.errors=null]
   */
  constructor(message, { statusCode = 500, errorCode = 'INTERNAL_ERROR', errors = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
