const express = require('express');
const router = express.Router();
const { getMyPurchases, getPurchaseHistory } = require('../controllers/purchaseController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/my', getMyPurchases);
router.get('/history', getPurchaseHistory);

module.exports = router;

