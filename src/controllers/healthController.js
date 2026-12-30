// src/controllers/healthController.js
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { getHealthStatus } = require('../services/healthService');

const checkHealth = asyncHandler(async (_req, res) => {
  const health = await getHealthStatus();

  if (!health.isHealthy) {
    return sendError(res, {
      statusCode: 503,
      message: health.message,
      data: health.data,
      errorCode: health.errorCode,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: health.message,
    data: health.data,
  });
});

module.exports = {
  checkHealth,
};
