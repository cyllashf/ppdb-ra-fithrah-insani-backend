// src/utils/asyncHandler.js
/**
 * Membungkus handler async Express agar error diteruskan ke globalErrorHandler.
 * @param {import('express').RequestHandler} fn
 * @returns {import('express').RequestHandler}
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
