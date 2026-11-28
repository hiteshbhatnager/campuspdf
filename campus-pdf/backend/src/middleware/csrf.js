const crypto = require('crypto');
const ApiResponse = require('../utils/apiResponse');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/payments/webhook',
  '/api/v1/webhooks/razorpay',
]);

const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * CSRF protection for cookie-authenticated SPA:
 * 1. Verifies Origin/Referer when present matches configured FRONTEND_URL.
 * 2. Enforces double-submit CSRF cookie + X-CSRF-Token header on state-changing
 *    requests when a session or CSRF cookie is present.
 */
const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method) || CSRF_EXEMPT_PATHS.has(req.path)) {
    return next();
  }

  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const origin = req.headers.origin ? req.headers.origin.replace(/\/+$/, '') : '';
  if (origin && !allowedOrigins.includes(origin)) {
    return ApiResponse.error(res, 'Forbidden: Invalid request origin', 403);
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];
  const hasAuthCookies = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);

  if (hasAuthCookies || cookieToken) {
    if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
      return ApiResponse.error(res, 'Forbidden: Invalid or missing CSRF token', 403);
    }
  }

  next();
};

module.exports = csrfProtection;

