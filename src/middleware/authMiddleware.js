// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const userRepository = require('../repositories/userRepository');

/**
 * Middleware autentikasi Bearer JWT.
 * Memverifikasi signature token, masa berlaku, dan memastikan akun masih aktif di DB.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Akses ditolak. Token autentikasi Bearer diperlukan.', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Akses ditolak. Token autentikasi kosong.', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  if (!env.jwt.secret) {
    throw new AppError('Konfigurasi JWT_SECRET belum diatur pada server.', {
      statusCode: 500,
      errorCode: 'JWT_NOT_CONFIGURED',
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch (err) {
    if (err && err.name === 'TokenExpiredError') {
      throw new AppError('Sesi login telah berakhir. Silakan login kembali.', {
        statusCode: 401,
        errorCode: 'TOKEN_EXPIRED',
      });
    }
    throw new AppError('Token autentikasi tidak valid.', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  const user = await userRepository.findById(payload.sub);
  if (!user || !user.is_active) {
    throw new AppError('Akun petugas tidak ditemukan atau sudah dinonaktifkan.', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  req.user = {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.user_role,
    lastLoginAt: user.last_login_at,
  };

  return next();
});

/**
 * Middleware otorisasi berbasis peran (RBAC).
 * @param {...string} allowedRoles - Contoh: 'admin', 'panitia'
 */
const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(
      new AppError('Autentikasi diperlukan sebelum memeriksa hak akses.', {
        statusCode: 401,
        errorCode: 'UNAUTHORIZED',
      })
    );
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('Anda tidak memiliki hak akses untuk tindakan ini.', {
        statusCode: 403,
        errorCode: 'FORBIDDEN',
      })
    );
  }

  return next();
};

module.exports = {
  authenticate,
  authorizeRoles,
};
