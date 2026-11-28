const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const { downloadPDF } = require('../controllers/purchaseController');
const { authenticate } = require('../middleware/auth');
const { downloadLimiter } = require('../middleware/rateLimiter');
const validateRequest = require('../middleware/validateRequest');

router.get(
  '/:pdfId',
  authenticate,
  downloadLimiter,
  [param('pdfId').isMongoId().withMessage('Invalid PDF ID')],
  validateRequest,
  downloadPDF
);

module.exports = router;

