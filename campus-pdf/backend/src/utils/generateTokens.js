const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_TTL_MS = 15 * 60 * 1000;

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(rawToken).digest('hex');

const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { userId: userId.toString(), role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

const generateRefreshToken = async (userId, metadata = {}) => {
  const rawToken = crypto.randomBytes(64).toString('hex');
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await RefreshToken.create({
    user: userId,
    hashedToken,
    expiresAt,
    userAgent: metadata.userAgent || '',
    ipAddress: metadata.ipAddress || '',
  });

  return rawToken;
};

const generateCsrfToken = () => crypto.randomBytes(32).toString('hex');

const getCookieOptions = (overrides = {}) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? process.env.COOKIE_SAME_SITE || 'none' : 'lax';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    ...overrides,
  };
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? process.env.COOKIE_SAME_SITE || 'none' : 'lax';
  const csrfToken = generateCsrfToken();

  res.cookie('accessToken', accessToken, getCookieOptions({ maxAge: ACCESS_TTL_MS }));
  res.cookie(
    'refreshToken',
    refreshToken,
    getCookieOptions({
      maxAge: REFRESH_TTL_MS,
      path: '/api/v1/auth',
    })
  );

  // Double-submit CSRF cookie + response header for cross-origin Vercel/Render SPAs
  res.cookie('csrfToken', csrfToken, {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    maxAge: REFRESH_TTL_MS,
    path: '/',
  });
  res.setHeader('X-CSRF-Token', csrfToken);
  return csrfToken;
};

const clearAuthCookies = (res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? process.env.COOKIE_SAME_SITE || 'none' : 'lax';
  res.clearCookie('accessToken', getCookieOptions());
  res.clearCookie('refreshToken', getCookieOptions({ path: '/api/v1/auth' }));
  res.clearCookie('csrfToken', {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    path: '/',
  });
};

module.exports = {
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  generateCsrfToken,
  setAuthCookies,
  clearAuthCookies,
};

