// src/controllers/masterDataController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const masterDataService = require('../services/masterDataService');

const updateInstitution = asyncHandler(async (req, res) => {
  const data = await masterDataService.updateInstitution(req.body, req.user?.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil lembaga berhasil diperbarui.',
    data,
  });
});

const updateProgram = asyncHandler(async (req, res) => {
  const data = await masterDataService.updateProgram(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Program kelas berhasil diperbarui.',
    data,
  });
});

const updateSchedule = asyncHandler(async (req, res) => {
  const data = await masterDataService.updateSchedule(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Tahapan jadwal PPDB berhasil diperbarui.',
    data,
  });
});

const updateSetting = asyncHandler(async (req, res) => {
  const data = await masterDataService.updateSetting(req.params.key, req.body, req.user?.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pengaturan PPDB berhasil diperbarui.',
    data,
  });
});

module.exports = {
  updateInstitution,
  updateProgram,
  updateSchedule,
  updateSetting,
};
