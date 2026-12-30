// src/controllers/registrationController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const registrationService = require('../services/registrationService');

const submitRegistration = asyncHandler(async (req, res) => {
  const isMultipart = Boolean(req.is('multipart/form-data'));
  const data = await registrationService.submitRegistration(req.body, req.files, { isMultipart });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Formulir pendaftaran berhasil diterima.',
    data,
  });
});

module.exports = {
  submitRegistration,
};
