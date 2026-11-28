const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  changePassword,
} = require('../controllers/userController');
const {
  updateProfileValidators,
  changePasswordValidators,
} = require('../validators/authValidators');
const validateRequest = require('../middleware/validateRequest');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/profile', getProfile);
router.put('/profile', updateProfileValidators, validateRequest, updateProfile);
router.put('/password', changePasswordValidators, validateRequest, changePassword);

module.exports = router;

