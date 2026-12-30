// src/controllers/whatsappController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const whatsappService = require('../services/whatsappService');

const getDeviceStatus = asyncHandler(async (_req, res) => {
  const data = await whatsappService.getDeviceStatus();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Status perangkat WhatsApp Fonnte berhasil diambil.',
    data,
  });
});

const sendCustomMessage = asyncHandler(async (req, res) => {
  const { target, message } = req.body || {};
  const data = await whatsappService.sendMessage({
    target,
    message,
    actorUserId: req.user?.id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pesan WhatsApp berhasil dikirim melalui Fonnte.',
    data,
  });
});

const notifyApplicant = asyncHandler(async (req, res) => {
  const { message = '' } = req.body || {};
  const data = await whatsappService.notifyApplicant(req.params.id, message, req.user?.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifikasi WhatsApp berhasil dikirim ke orang tua/wali.',
    data,
  });
});

module.exports = {
  getDeviceStatus,
  sendCustomMessage,
  notifyApplicant,
};
