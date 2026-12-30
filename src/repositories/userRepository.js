// src/repositories/userRepository.js
const { pool } = require('../config/database');

/**
 * Mencari akun petugas berdasarkan username (termasuk password_hash khusus untuk verifikasi login).
 */
async function findByUsername(username) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       username,
       password_hash,
       full_name,
       user_role,
       is_active,
       last_login_at,
       created_at,
       updated_at
     FROM users
     WHERE username = ?
     LIMIT 1`,
    [username]
  );
  return rows[0] || null;
}

/**
 * Mencari profil publik petugas berdasarkan ID (tanpa password_hash).
 */
async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT
       id,
       username,
       full_name,
       user_role,
       is_active,
       last_login_at,
       created_at,
       updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Memperbarui waktu login terakhir petugas.
 */
async function updateLastLogin(id) {
  await pool.execute(
    'UPDATE users SET last_login_at = NOW() WHERE id = ?',
    [id]
  );
}

/**
 * Insert/update akun petugas (digunakan oleh skrip seed).
 */
async function upsertUser({ username, passwordHash, fullName, role, isActive = 1 }) {
  const [result] = await pool.execute(
    `INSERT INTO users (username, password_hash, full_name, user_role, is_active)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       password_hash = VALUES(password_hash),
       full_name = VALUES(full_name),
       user_role = VALUES(user_role),
       is_active = VALUES(is_active)`,
    [username, passwordHash, fullName, role, isActive]
  );
  return result;
}

module.exports = {
  findByUsername,
  findById,
  updateLastLogin,
  upsertUser,
};
