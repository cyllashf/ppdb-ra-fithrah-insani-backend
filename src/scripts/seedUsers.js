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
  // Jangan pernah memasang password demo pada database production.
  if (
    process.env.NODE_ENV === 'production' &&
    !(process.env.SEED_ADMIN_PASSWORD && process.env.SEED_PANITIA_PASSWORD)
  ) {
    throw new Error('Pada production, SEED_ADMIN_PASSWORD dan SEED_PANITIA_PASSWORD wajib diisi.');
  }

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
