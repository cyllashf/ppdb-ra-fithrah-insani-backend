// src/controllers/publicContentController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const publicContentService = require('../services/publicContentService');

const getHomeData = asyncHandler(async (_req, res) => {
  const data = await publicContentService.getHomeData();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data beranda berhasil diambil.',
    data,
  });
});

const getInstitutionInfo = asyncHandler(async (_req, res) => {
  const data = await publicContentService.getInstitutionInfo();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil lembaga dan pengaturan PPDB berhasil diambil.',
    data,
  });
});

const getPrograms = asyncHandler(async (_req, res) => {
  const data = await publicContentService.getPrograms();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar program kelas berhasil diambil.',
    data,
  });
});

const getSchedules = asyncHandler(async (_req, res) => {
  const data = await publicContentService.getSchedules();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Jadwal PPDB berhasil diambil.',
    data,
  });
});

const getRequirements = asyncHandler(async (_req, res) => {
  const data = await publicContentService.getRequirements();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar persyaratan administrasi berhasil diambil.',
    data,
  });
});

module.exports = {
  getHomeData,
  getInstitutionInfo,
  getPrograms,
  getSchedules,
  getRequirements,
};
