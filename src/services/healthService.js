// src/services/healthService.js
const env = require('../config/env');
const { testConnection } = require('../config/database');

async function getHealthStatus() {
  const dbStatus = await testConnection();
  const timestamp = new Date().toISOString();

  if (dbStatus.connected) {
    return {
      isHealthy: true,
      message: 'Server dan database berjalan normal.',
      data: {
        status: 'ok',
        service: 'ppdb-ra-fithrah-insani-api',
        environment: env.nodeEnv,
        database: {
          connected: true,
          latencyMs: dbStatus.latencyMs,
        },
        uptimeSeconds: Number(process.uptime().toFixed(2)),
        timestamp,
      },
    };
  }

  return {
    isHealthy: false,
    message: 'Server aktif, namun koneksi database bermasalah.',
    errorCode: 'DB_UNAVAILABLE',
    data: {
      status: 'degraded',
      database: {
        connected: false,
      },
      timestamp,
    },
  };
}

module.exports = {
  getHealthStatus,
};
