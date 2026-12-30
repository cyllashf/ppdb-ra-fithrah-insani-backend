// src/routes/publicRoutes.js
const express = require('express');
const {
  getHomeData,
  getInstitutionInfo,
  getPrograms,
  getSchedules,
  getRequirements,
} = require('../controllers/publicContentController');

const router = express.Router();

router.get('/home', getHomeData);
router.get('/institution', getInstitutionInfo);
router.get('/programs', getPrograms);
router.get('/schedules', getSchedules);
router.get('/requirements', getRequirements);

module.exports = router;
