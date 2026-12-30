// src/routes/adminRoutes.js
const express = require('express');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/adminApplicantController');
const {
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');
const {
  updateInstitution,
  updateProgram,
  updateSchedule,
  updateSetting,
} = require('../controllers/masterDataController');
const { notifyApplicant } = require('../controllers/whatsappController');
const { uploadSingleApplicantDocument } = require('../middleware/uploadMiddleware');
const whatsappRoutes = require('./whatsappRoutes');

const router = express.Router();

// Seluruh endpoint /admin/* wajib Bearer JWT (role admin atau panitia)
router.use(authenticate, authorizeRoles('admin', 'panitia'));

// Phase 2: Dashboard Summary
router.get('/dashboard/summary', getDashboardSummary);

// Phase 3: Announcements CRUD (delete khusus role admin)
router.post('/announcements', createAnnouncement);
router.patch('/announcements/:id', updateAnnouncement);
router.delete('/announcements/:id', authorizeRoles('admin'), deleteAnnouncement);

// Phase 4: Applicants Management, Verification, History & CSV Report
router.get('/applicants', listApplicants);
router.get('/applicants/:id', getApplicantDetail);
router.patch('/applicants/:id/status', updateApplicantStatus);
router.patch('/applicants/:id/documents/:docType', updateApplicantDocumentStatus);
router.get('/applicants/:id/documents/:docType/file', getApplicantDocumentFile);
router.put('/applicants/:id/documents/:docType/file', uploadSingleApplicantDocument, uploadApplicantDocumentFile);
router.get('/applicants/:id/history', getApplicantHistory);
router.delete('/applicants/:id', authorizeRoles('admin'), deleteApplicant);
router.get('/reports/applicants/export', exportApplicantsCsv);

// Phase 5: Master Data & Settings (Admin Only)
router.put('/institution', authorizeRoles('admin'), updateInstitution);
router.patch('/programs/:id', authorizeRoles('admin'), updateProgram);
router.put('/schedules/:id', authorizeRoles('admin'), updateSchedule);
router.put('/settings/:key', authorizeRoles('admin'), updateSetting);

// Phase 5: WhatsApp Gateway (Fonnte) — Admin & Panitia
router.use('/whatsapp', whatsappRoutes);
router.post('/applicants/:id/notify-whatsapp', notifyApplicant);

module.exports = router;
