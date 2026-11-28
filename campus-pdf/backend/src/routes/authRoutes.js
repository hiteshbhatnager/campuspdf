const express = require('express');
const router = express.Router();
const {
  getCsrf,
  register,
  login,
  refresh,
  logout,
  me,
} = require('../controllers/authController');
const { registerValidators, loginValidators } = require('../validators/authValidators');
const validateRequest = require('../middleware/validateRequest');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.get('/csrf', getCsrf);
router.post('/register', authLimiter, registerValidators, validateRequest, register);
router.post('/login', authLimiter, loginValidators, validateRequest, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);

module.exports = router;

