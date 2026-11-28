const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
  });

const authLimiter = createLimiter(
  15 * 60 * 1000,
  15,
  'Too many authentication attempts. Please try again after 15 minutes.'
);

const apiLimiter = createLimiter(
  15 * 60 * 1000,
  300,
  'Too many requests. Please slow down and try again shortly.'
);

const downloadLimiter = createLimiter(
  15 * 60 * 1000,
  60,
  'Too many download requests. Please try again after a few minutes.'
);

module.exports = { authLimiter, apiLimiter, downloadLimiter };

