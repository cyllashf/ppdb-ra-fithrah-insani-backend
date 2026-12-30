// src/routes/registrationRoutes.js
const express = require('express');
const { submitRegistration } = require('../controllers/registrationController');
const { uploadRegistrationDocuments } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/', uploadRegistrationDocuments, submitRegistration);

module.exports = router;
