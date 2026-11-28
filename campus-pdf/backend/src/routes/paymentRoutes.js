const express = require('express');
const router = express.Router();
const { verifyPayment } = require('../controllers/paymentController');
const { verifyPaymentValidators } = require('../validators/pdfValidators');
const validateRequest = require('../middleware/validateRequest');
const { authenticate } = require('../middleware/auth');

router.post('/verify', authenticate, verifyPaymentValidators, validateRequest, verifyPayment);

module.exports = router;

