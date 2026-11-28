const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const {
  getDashboardStats,
  getSalesAnalytics,
  getUsers,
  toggleUserStatus,
  getAllOrders,
  listCategories,
  createCategory,
  deleteCategory,
} = require('../controllers/adminController');
const {
  adminListPDFs,
  adminGetPDF,
  uploadPDF,
  updatePDF,
  deletePDF,
} = require('../controllers/pdfController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { uploadPDF: uploadMiddleware } = require('../middleware/uploadMiddleware');
const {
  createPDFValidators,
  updatePDFValidators,
  categoryValidators,
} = require('../validators/pdfValidators');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticate, requireAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/analytics', getSalesAnalytics);

router.get('/users', getUsers);
router.patch(
  '/users/:id/toggle-status',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validateRequest,
  toggleUserStatus
);

router.get('/orders', getAllOrders);

router.get('/categories', listCategories);
router.post('/categories', categoryValidators, validateRequest, createCategory);
router.delete(
  '/categories/:id',
  [param('id').isMongoId().withMessage('Invalid category ID')],
  validateRequest,
  deleteCategory
);

router.get('/pdfs', adminListPDFs);
router.get(
  '/pdfs/:id',
  [param('id').isMongoId().withMessage('Invalid PDF ID')],
  validateRequest,
  adminGetPDF
);
router.post(
  '/pdfs',
  uploadMiddleware.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  createPDFValidators,
  validateRequest,
  uploadPDF
);
router.put(
  '/pdfs/:id',
  uploadMiddleware.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  updatePDFValidators,
  validateRequest,
  updatePDF
);
router.delete(
  '/pdfs/:id',
  [param('id').isMongoId().withMessage('Invalid PDF ID')],
  validateRequest,
  deletePDF
);

module.exports = router;

