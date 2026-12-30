// src/controllers/announcementController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const announcementService = require('../services/announcementService');

const listPublicAnnouncements = asyncHandler(async (req, res) => {
  const data = await announcementService.listPublishedAnnouncements(req.query.category);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar pengumuman berhasil diambil.',
    data,
    meta: { total: data.length },
  });
});

const getPublicAnnouncementDetail = asyncHandler(async (req, res) => {
  const data = await announcementService.getPublishedAnnouncementById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail pengumuman berhasil diambil.',
    data,
  });
});

const createAnnouncement = asyncHandler(async (req, res) => {
  const data = await announcementService.createAnnouncement(req.body, req.user?.id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pengumuman baru berhasil diterbitkan.',
    data,
  });
});

const updateAnnouncement = asyncHandler(async (req, res) => {
  const data = await announcementService.updateAnnouncement(req.params.id, req.body, req.user?.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pengumuman berhasil diperbarui.',
    data,
  });
});

const deleteAnnouncement = asyncHandler(async (req, res) => {
  const data = await announcementService.deleteAnnouncement(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pengumuman berhasil dihapus.',
    data,
  });
});

module.exports = {
  listPublicAnnouncements,
  getPublicAnnouncementDetail,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
