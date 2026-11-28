const { body } = require('express-validator');

const registerValidators = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must include uppercase, lowercase, and a number'),
  body('college').optional().trim().isLength({ max: 150 }),
  body('course').optional().trim().isLength({ max: 100 }),
  body('semester').optional().trim().isLength({ max: 20 }),
];

const loginValidators = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

const updateProfileValidators = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('college').optional().trim().isLength({ max: 150 }),
  body('course').optional().trim().isLength({ max: 100 }),
  body('semester').optional().trim().isLength({ max: 20 }),
];

const changePasswordValidators = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must include uppercase, lowercase, and a number'),
];

module.exports = {
  registerValidators,
  loginValidators,
  updateProfileValidators,
  changePasswordValidators,
};

