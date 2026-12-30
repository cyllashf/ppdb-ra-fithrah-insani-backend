// src/routes/index.js
const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const publicRoutes = require('./publicRoutes');
const announcementRoutes = require('./announcementRoutes');
const registrationRoutes = require('./registrationRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

// Phase 1: Health check
router.use('/health', healthRoutes);

// Phase 2: Auth & Admin Dashboard Summary
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);

// Phase 3: Public Content & Announcements
router.use('/public', publicRoutes);
router.use('/announcements', announcementRoutes);

// Phase 4: Public Registrations
router.use('/registrations', registrationRoutes);

module.exports = router;
