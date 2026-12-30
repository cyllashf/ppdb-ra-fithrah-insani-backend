// src/config/database.js
const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
  connectTimeout: 5000,
  // Wajib untuk MySQL 8+/9 (caching_sha2_password) tanpa TLS. Database hanya
  // diakses lewat jaringan privat.
  allowPublicKeyRetrieval: true,
  timezone: '+07:00',
  // Kolom DATE (tanggal lahir, tanggal daftar) dibaca sebagai teks agar tidak
  // mundur sehari saat diubah ke UTC.
  dateStrings: ['DATE'],
  charset: 'utf8mb4',
});

/**
 * Menguji konektivitas MySQL pool dengan query ringan `SELECT 1`.
 */
async function testConnection() {
  const start = Date.now();
  try {
    await pool.execute('SELECT 1 AS ok');
    return {
      connected: true,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      connected: false,
      latencyMs: Date.now() - start,
      errorCode: err.code || 'DB_CONNECTION_FAILED',
      errorMessage: err.message,
    };
  }
}

/**
 * Menjalankan callback di dalam transaksi SQL (COMMIT / ROLLBACK otomatis).
 * @param {(connection: import('mysql2/promise').PoolConnection) => Promise<T>} callback
 * @returns {Promise<T>}
 * @template T
 */
async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  testConnection,
  withTransaction,
  closePool,
};
