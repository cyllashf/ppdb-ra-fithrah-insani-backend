// src/app.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

// Security headers
app.use(helmet());

// CORS sesuai konfigurasi environment
app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan non-browser client (curl, Postman, server-to-server)
      if (!origin) return callback(null, true);
      if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new AppError(`Origin ${origin} tidak diizinkan oleh kebijakan CORS.`, {
          statusCode: 403,
          errorCode: 'CORS_FORBIDDEN',
        })
      );
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);

// Parser body JSON & URL-encoded
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Routing API v1
app.use('/api/v1', apiRoutes);

// 404 & global error handler
app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
