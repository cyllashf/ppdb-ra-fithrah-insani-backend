// src/server.js
const app = require('./app');
const env = require('./config/env');
const { testConnection, closePool } = require('./config/database');

async function startServer() {
  const dbCheck = await testConnection();
  if (dbCheck.connected) {
    console.log(
      `[DB] Terhubung ke MySQL (${env.db.host}:${env.db.port}/${env.db.name}) dalam ${dbCheck.latencyMs}ms.`
    );
  } else {
    console.warn(
      `[DB] Peringatan: Belum dapat terhubung ke MySQL (${dbCheck.errorCode}: ${dbCheck.errorMessage}). Server tetap berjalan dalam status degraded agar /api/v1/health dapat melaporkan status.`
    );
  }

  const server = app.listen(env.port, () => {
    console.log(
      `[SERVER] PPDB RA. Fithrah Insani API berjalan di http://localhost:${env.port}/api/v1 (${env.nodeEnv})`
    );
  });

  const shutdown = (signal) => {
    console.log(`\n[SERVER] Menerima ${signal}. Menutup server dan koneksi pool database...`);
    server.close(async () => {
      try {
        await closePool();
        console.log('[DB] Pool MySQL ditutup dengan aman.');
        process.exit(0);
      } catch (err) {
        console.error('[DB] Gagal menutup pool MySQL:', err.message);
        process.exit(1);
      }
    });

    // Pengaman bila koneksi HTTP menggantung terlalu lama
    setTimeout(() => {
      console.error('[SERVER] Shutdown paksa karena melebihi batas waktu.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[SERVER] Gagal memulai aplikasi:', err);
  process.exit(1);
});
