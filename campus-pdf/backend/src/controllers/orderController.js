const crypto = require('crypto');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const PDF = require('../models/PDF');
const { createRazorpayOrder } = require('../services/razorpayService');
const ApiResponse = require('../utils/apiResponse');

const isPaymentsEnabled = () => process.env.PAYMENTS_ENABLED === 'true';

const createOrder = async (req, res, next) => {
  try {
    if (!isPaymentsEnabled()) {
      return ApiResponse.error(
        res,
        'Payments are temporarily disabled while Razorpay integration is pending.',
        503
      );
    }

    const { pdfId } = req.body;

    const pdf = await PDF.findOne({ _id: pdfId, isPublished: true });
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found or unavailable', 404);
    }

    const alreadyPurchased = await Purchase.findOne({ user: req.user._id, pdf: pdf._id });
    if (alreadyPurchased) {
      return ApiResponse.error(res, 'You have already purchased this PDF', 409);
    }

    // Reuse active pending order for same user + PDF if price hasn't changed
    const existingPending = await Order.findOne({
      user: req.user._id,
      pdf: pdf._id,
      status: 'pending',
      amount: pdf.price,
    });

    if (existingPending) {
      return ApiResponse.success(
        res,
        {
          orderId: existingPending.razorpayOrderId,
          amount: Math.round(existingPending.amount * 100),
          currency: existingPending.currency,
          dbOrderId: existingPending._id,
          keyId: process.env.RAZORPAY_KEY_ID,
          pdfTitle: pdf.title,
        },
        'Pending order resumed'
      );
    }

    const receipt = `cpdf_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
    const rzpOrder = await createRazorpayOrder(pdf.price, receipt, {
      userId: req.user._id.toString(),
      pdfId: pdf._id.toString(),
    });

    const order = await Order.create({
      user: req.user._id,
      pdf: pdf._id,
      amount: pdf.price,
      currency: 'INR',
      razorpayOrderId: rzpOrder.id,
      status: 'pending',
    });

    return ApiResponse.success(
      res,
      {
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        dbOrderId: order._id,
        keyId: process.env.RAZORPAY_KEY_ID,
        pdfTitle: pdf.title,
      },
      'Order created',
      201
    );
  } catch (error) {
    next(error);
  }
};

const getUserOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('pdf', 'title subject course semester price')
      .sort('-createdAt');
    return ApiResponse.success(res, { orders });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getUserOrders,
};

