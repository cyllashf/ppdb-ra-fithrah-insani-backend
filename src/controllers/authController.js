// src/controllers/authController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  const result = await authService.login({ username, password });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login berhasil.',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const profile = await authService.getCurrentProfile(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil petugas aktif berhasil diambil.',
    data: profile,
  });
});

const logout = asyncHandler(async (_req, res) => {
  const result = await authService.logout();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logout berhasil. Silakan hapus token pada perangkat Anda.',
    data: result,
  });
});

module.exports = {
  login,
  getMe,
  logout,
};
