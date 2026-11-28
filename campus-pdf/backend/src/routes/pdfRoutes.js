const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const {
  listPDFs,
  getFilterMetadata,
  getPDF,
  getPDFPreview,
  streamPDFPreview,
  streamPDFThumbnail,
} = require('../controllers/pdfController');
const { optionalAuth } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

const idParam = [param('id').isMongoId().withMessage('Invalid PDF ID')];

router.get('/', listPDFs);
router.get('/meta', getFilterMetadata);
router.get('/:id', idParam, validateRequest, optionalAuth, getPDF);
router.get('/:id/preview', idParam, validateRequest, getPDFPreview);
router.get('/:id/preview/file', idParam, validateRequest, streamPDFPreview);
router.get('/:id/thumbnail', idParam, validateRequest, streamPDFThumbnail);

module.exports = router;

