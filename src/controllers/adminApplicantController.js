// src/controllers/adminApplicantController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const adminApplicantService = require('../services/adminApplicantService');

const getDashboardSummary = asyncHandler(async (_req, res) => {
  const summary = await adminApplicantService.getDashboardSummary();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ringkasan statistik dashboard berhasil diambil.',
    data: summary,
  });
});

const listApplicants = asyncHandler(async (req, res) => {
  const { items, meta } = await adminApplicantService.listApplicants(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar pendaftar berhasil diambil.',
    data: items,
    meta,
  });
});

const getApplicantDetail = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.getApplicantDetail(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail pendaftar berhasil diambil.',
    data,
  });
});

const updateApplicantStatus = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.updateApplicantStatus(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Status pendaftar berhasil diperbarui.',
    data,
  });
});

const updateApplicantDocumentStatus = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.updateApplicantDocumentStatus(
    req.params.id,
    req.params.docType,
    req.body,
    req.user
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Status verifikasi dokumen berhasil diperbarui.',
    data,
  });
});

const getApplicantDocumentFile = asyncHandler(async (req, res) => {
  const { absolutePath, fileName, mimeType } = await adminApplicantService.getApplicantDocumentFile(
    req.params.id,
    req.params.docType
  );
  const isDownload = String(req.query.download || '') === '1' || String(req.query.download || '').toLowerCase() === 'true';
  const disposition = isDownload ? 'attachment' : 'inline';

  res.setHeader('Content-Type', mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${disposition}; filename="${fileName}"`);
  return res.sendFile(absolutePath);
});

const uploadApplicantDocumentFile = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.uploadApplicantDocumentFile(
    req.params.id,
    req.params.docType,
    req.file,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berkas dokumen pendaftar berhasil diunggah.',
    data,
  });
});

const getApplicantHistory = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.getApplicantHistory(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Riwayat perubahan status berhasil diambil.',
    data,
  });
});

const deleteApplicant = asyncHandler(async (req, res) => {
  const data = await adminApplicantService.deleteApplicant(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data pendaftar berhasil dihapus.',
    data,
  });
});

const exportApplicantsCsv = asyncHandler(async (req, res) => {
  const { filename, csv } = await adminApplicantService.exportApplicantsCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
});

module.exports = {
  getDashboardSummary,
  listApplicants,
  getApplicantDetail,
  updateApplicantStatus,
  updateApplicantDocumentStatus,
  getApplicantDocumentFile,
  uploadApplicantDocumentFile,
  getApplicantHistory,
  deleteApplicant,
  exportApplicantsCsv,
};
