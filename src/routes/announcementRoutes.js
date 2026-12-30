// src/routes/announcementRoutes.js
const express = require('express');
const {
  listPublicAnnouncements,
  getPublicAnnouncementDetail,
} = require('../controllers/announcementController');

const router = express.Router();

router.get('/', listPublicAnnouncements);
router.get('/:id', getPublicAnnouncementDetail);

module.exports = router;
