const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const { downloadPDF, streamPurchasedPDF } = require('../controllers/purchaseController');
const { authenticate } = require('../middleware/auth');
const { downloadLimiter } = require('../middleware/rateLimiter');
const validateRequest = require('../middleware/validateRequest');

const pdfIdParam = [param('pdfId').isMongoId().withMessage('Invalid PDF ID')];

router.get('/:pdfId', authenticate, downloadLimiter, pdfIdParam, validateRequest, downloadPDF);
router.get(
  '/:pdfId/file',
  authenticate,
  downloadLimiter,
  pdfIdParam,
  validateRequest,
  streamPurchasedPDF
);

module.exports = router;

