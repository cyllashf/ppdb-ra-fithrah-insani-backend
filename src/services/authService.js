// src/services/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const userRepository = require('../repositories/userRepository');

function formatUserResponse(userRow, { includeLastLogin = false } = {}) {
  const formatted = {
    id: userRow.id,
    username: userRow.username,
    fullName: userRow.full_name,
    role: userRow.user_role,
  };

  if (includeLastLogin) {
    formatted.lastLoginAt = userRow.last_login_at
      ? new Date(userRow.last_login_at).toISOString()
      : null;
  }

  return formatted;
}

/**
 * Autentikasi petugas PPDB menggunakan username & password (bcryptjs) lalu terbitkan JWT.
 */
async function login({ username, password }) {
  const cleanUsername = typeof username === 'string' ? username.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  const errors = {};
  if (!cleanUsername) errors.username = 'Username wajib diisi.';
  if (!rawPassword) errors.password = 'Kata sandi wajib diisi.';

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validasi data login gagal.', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
      errors,
    });
  }

  if (!env.jwt.secret) {
    throw new AppError('Konfigurasi JWT_SECRET belum diatur pada server.', {
      statusCode: 500,
      errorCode: 'JWT_NOT_CONFIGURED',
    });
  }

  const user = await userRepository.findByUsername(cleanUsername);
  if (!user || !user.is_active) {
    throw new AppError('Username atau kata sandi tidak sesuai.', {
      statusCode: 401,
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  // Pastikan bukan placeholder non-bcrypt sebelum membandingkan
  const isBcryptHash = typeof user.password_hash === 'string' && /^\$2[aby]\$\d{2}\$/.test(user.password_hash);
  if (!isBcryptHash) {
    throw new AppError('Akun petugas belum diinisialisasi. Jalankan skrip seedUsers terlebih dahulu.', {
      statusCode: 500,
      errorCode: 'ACCOUNT_NOT_SEEDED',
    });
  }

  const isMatch = await bcrypt.compare(rawPassword, user.password_hash);
  if (!isMatch) {
    throw new AppError('Username atau kata sandi tidak sesuai.', {
      statusCode: 401,
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  await userRepository.updateLastLogin(user.id);

  const token = jwt.sign(
    {
      sub: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.user_role,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return {
    token,
    user: formatUserResponse(user),
  };
}

/**
 * Mengambil profil petugas aktif berdasarkan ID user.
 */
async function getCurrentProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user || !user.is_active) {
    throw new AppError('Akun petugas tidak ditemukan atau tidak aktif.', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  return formatUserResponse(user, { includeLastLogin: true });
}

/**
 * Logout stateless JWT (client menghapus token dari penyimpanan lokal).
 */
async function logout() {
  return { loggedOut: true };
}

module.exports = {
  login,
  getCurrentProfile,
  logout,
};
