// src/scripts/seedUsers.js
// Mengisi hash bcryptjs valid untuk akun demo petugas PPDB (admin & panitia)
// serta mengaktifkan `is_active = 1` sesuai sot_backend/database/demoData.sql.
const bcrypt = require('bcryptjs');
const { closePool } = require('../config/database');
const userRepository = require('../repositories/userRepository');

const DEMO_USERS = [
  {
    username: 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'admin123',
    fullName: 'Administrator PPDB',
    role: 'admin',
  },
  {
    username: 'panitia',
    password: process.env.SEED_PANITIA_PASSWORD || 'panitia123',
    fullName: 'Panitia Penerimaan Santri',
    role: 'panitia',
  },
];

async function runSeed() {
  const saltRounds = 10;

  for (const account of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(account.password, saltRounds);
    await userRepository.upsertUser({
      username: account.username,
      passwordHash,
      fullName: account.fullName,
      role: account.role,
      isActive: 1,
    });
    console.log(`[SEED] Akun '${account.username}' (role: ${account.role}) berhasil di-hash & diaktifkan.`);
  }
}

runSeed()
  .catch((err) => {
    console.error('[SEED] Gagal menjalankan seedUsers:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
