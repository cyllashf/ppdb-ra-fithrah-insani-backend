// src/routes/whatsappRoutes.js
const express = require('express');
const {
  getDeviceStatus,
  sendCustomMessage,
} = require('../controllers/whatsappController');

const router = express.Router();

router.get('/device', getDeviceStatus);
router.post('/send', sendCustomMessage);

module.exports = router;
