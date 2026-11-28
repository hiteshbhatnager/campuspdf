const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const {
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  generateCsrfToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../utils/generateTokens');
const ApiResponse = require('../utils/apiResponse');

const getCsrf = (req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? process.env.COOKIE_SAME_SITE || 'none' : 'lax';
  const token = req.cookies?.csrfToken || generateCsrfToken();
  res.cookie('csrfToken', token, {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.setHeader('X-CSRF-Token', token);
  return ApiResponse.success(res, { csrfToken: token }, 'CSRF token ready');
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, college, course, semester } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return ApiResponse.error(res, 'An account with this email already exists', 409);
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
      college: college || '',
      course: course || '',
      semester: semester || '',
    });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = await generateRefreshToken(user._id, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, accessToken, refreshToken);

    return ApiResponse.success(res, { user: user.toSafeObject() }, 'Registration successful', 201);
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return ApiResponse.error(res, 'Invalid email or password', 401);
    }
    if (!user.isActive) {
      return ApiResponse.error(res, 'Your account has been deactivated. Contact support.', 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return ApiResponse.error(res, 'Invalid email or password', 401);
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = await generateRefreshToken(user._id, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, accessToken, refreshToken);

    return ApiResponse.success(res, { user: user.toSafeObject() }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const rawToken = req.cookies?.refreshToken;
    if (!rawToken) {
      return ApiResponse.error(res, 'Refresh session missing', 401);
    }

    const hashedToken = hashToken(rawToken);
    const tokenDoc = await RefreshToken.findOne({
      hashedToken,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!tokenDoc) {
      clearAuthCookies(res);
      return ApiResponse.error(res, 'Invalid or expired session', 401);
    }

    const user = await User.findById(tokenDoc.user);
    if (!user || !user.isActive) {
      clearAuthCookies(res);
      return ApiResponse.error(res, 'User not found or inactive', 401);
    }

    // Rotate refresh token
    tokenDoc.revokedAt = new Date();
    await tokenDoc.save();

    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = await generateRefreshToken(user._id, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, newAccessToken, newRefreshToken);

    return ApiResponse.success(res, { user: user.toSafeObject() }, 'Session refreshed');
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const rawToken = req.cookies?.refreshToken;
    if (rawToken) {
      const hashedToken = hashToken(rawToken);
      await RefreshToken.updateOne({ hashedToken }, { revokedAt: new Date() });
    }
    clearAuthCookies(res);
    return ApiResponse.success(res, {}, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

const me = async (req, res) => {
  const safeUser = req.user.toSafeObject ? req.user.toSafeObject() : req.user;
  return ApiResponse.success(res, { user: safeUser }, 'Authenticated user fetched');
};

module.exports = {
  getCsrf,
  register,
  login,
  refresh,
  logout,
  me,
};

