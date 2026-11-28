const { body, param } = require('express-validator');

const createPDFValidators = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters'),
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 100 }),
  body('course').trim().notEmpty().withMessage('Course/Branch is required').isLength({ max: 100 }),
  body('semester').trim().notEmpty().withMessage('Semester is required').isLength({ max: 20 }),
  body('college').optional().trim().isLength({ max: 150 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').isFloat({ min: 1, max: 50000 }).withMessage('Price must be between ₹1 and ₹50,000'),
  body('pageCount').optional().isInt({ min: 1, max: 5000 }).withMessage('Page count must be a positive integer'),
  body('previewExcerpt').optional().trim().isLength({ max: 1200 }),
];

const updatePDFValidators = [
  param('id').isMongoId().withMessage('Invalid PDF ID'),
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().trim().notEmpty().isLength({ max: 3000 }),
  body('subject').optional().trim().notEmpty().isLength({ max: 100 }),
  body('course').optional().trim().notEmpty().isLength({ max: 100 }),
  body('semester').optional().trim().notEmpty().isLength({ max: 20 }),
  body('college').optional().trim().isLength({ max: 150 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').optional().isFloat({ min: 1, max: 50000 }),
  body('pageCount').optional().isInt({ min: 1, max: 5000 }),
  body('previewExcerpt').optional().trim().isLength({ max: 1200 }),
];

const createOrderValidators = [
  body('pdfId').isMongoId().withMessage('Valid PDF ID is required'),
];

const verifyPaymentValidators = [
  body('razorpayOrderId').trim().notEmpty().withMessage('Razorpay Order ID is required'),
  body('razorpayPaymentId').trim().notEmpty().withMessage('Razorpay Payment ID is required'),
  body('razorpaySignature').trim().notEmpty().withMessage('Razorpay Signature is required'),
  body('dbOrderId').isMongoId().withMessage('Valid Order ID is required'),
];

const categoryValidators = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('type').isIn(['category', 'subject', 'course']).withMessage('Type must be category, subject, or course'),
];

module.exports = {
  createPDFValidators,
  updatePDFValidators,
  createOrderValidators,
  verifyPaymentValidators,
  categoryValidators,
};

