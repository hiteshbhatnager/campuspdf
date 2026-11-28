const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');

const verifyTokenAndLoadUser = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  const user = await User.findById(decoded.userId).select('-password');
  if (!user || !user.isActive) {
    return null;
  }
  return user;
};

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token) {
      return ApiResponse.error(res, 'Authentication required', 401);
    }

    const user = await verifyTokenAndLoadUser(token);
    if (!user) {
      return ApiResponse.error(res, 'User not found or account inactive', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.error(res, 'Session expired, please refresh', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.error(res, 'Invalid authentication token', 401);
    }
    logger.error('Auth middleware failure', { message: error.message });
    return ApiResponse.error(res, 'Authentication failed', 401);
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token) return next();

    const user = await verifyTokenAndLoadUser(token);
    if (user) req.user = user;
  } catch {
    // Ignore invalid/expired optional auth tokens on public routes
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return ApiResponse.error(res, 'Forbidden: Admin privileges required', 403);
  }
  next();
};

const requireStudent = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return ApiResponse.error(res, 'Forbidden: Student account required', 403);
  }
  next();
};

module.exports = {
  authenticate,
  optionalAuth,
  requireAdmin,
  requireStudent,
};

