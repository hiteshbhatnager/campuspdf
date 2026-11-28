const express = require('express');
const router = express.Router();
const { createOrder, getUserOrders } = require('../controllers/orderController');
const { createOrderValidators } = require('../validators/pdfValidators');
const validateRequest = require('../middleware/validateRequest');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.post('/', createOrderValidators, validateRequest, createOrder);
router.get('/my', getUserOrders);

module.exports = router;

