// src/config/env.js
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsePort = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || parsed > 65535) {
    return fallback;
  }
  return parsed;
};

const parseCorsOrigins = (value) => {
  if (!value || !String(value).trim()) {
    return ['http://localhost:5173'];
  }
  return String(value)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

if (isProduction) {
  const requiredInProd = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
  const missing = requiredInProd.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Variabel environment wajib belum diisi pada mode production: ${missing.join(', ')}`);
  }
}

const env = Object.freeze({
  nodeEnv,
  isProduction,
  port: parsePort(process.env.PORT, 5000),
  db: Object.freeze({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parsePort(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'ppdb_ra_fithrah_insani',
  }),
  jwt: Object.freeze({
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  }),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  fonnteToken: process.env.FONNTE_TOKEN || '',
});

module.exports = env;
