const mongoose = require('mongoose');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const PDF = require('../models/PDF');
const {
  verifyPaymentSignature,
  verifyWebhookSignature,
} = require('../services/razorpayService');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * Atomically marks an order paid and records the Purchase inside a MongoDB
 * transaction when replica-set transactions are supported, with safe fallback
 * using conditional atomic update for standalone MongoDB instances.
 */
const finalizePaidOrder = async ({ orderFilter, razorpayPaymentId }) => {
  const executeWork = async (session = null) => {
    const opts = session ? { session, new: true } : { new: true };
    const updatedOrder = await Order.findOneAndUpdate(
      { ...orderFilter, status: 'pending' },
      {
        $set: {
          status: 'paid',
          razorpayPaymentId,
          paidAt: new Date(),
        },
      },
      opts
    );

    if (!updatedOrder) {
      const existing = await Order.findOne(orderFilter, null, session ? { session } : {});
      return { order: existing, alreadyProcessed: existing?.status === 'paid' };
    }

    const existingPurchase = await Purchase.findOne(
      { user: updatedOrder.user, pdf: updatedOrder.pdf },
      null,
      session ? { session } : {}
    );

    if (!existingPurchase) {
      await Purchase.create(
        [
          {
            user: updatedOrder.user,
            pdf: updatedOrder.pdf,
            order: updatedOrder._id,
            purchasedAt: new Date(),
          },
        ],
        session ? { session } : {}
      );

      await PDF.findByIdAndUpdate(
        updatedOrder.pdf,
        { $inc: { purchaseCount: 1 } },
        session ? { session } : {}
      );
    }

    return { order: updatedOrder, alreadyProcessed: false };
  };

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await executeWork(session);
    });
    return result;
  } catch (err) {
    // Standalone MongoDB servers (without replica set) throw code 20 / IllegalOperation on transactions
    if (
      err.code === 20 ||
      err.codeName === 'IllegalOperation' ||
      /Transaction numbers are only allowed on a replica set/i.test(err.message)
    ) {
      return executeWork(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

const isPaymentsEnabled = () => process.env.PAYMENTS_ENABLED === 'true';

const verifyPayment = async (req, res, next) => {
  try {
    if (!isPaymentsEnabled()) {
      return ApiResponse.error(
        res,
        'Payments are temporarily disabled while Razorpay integration is pending.',
        503
      );
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, dbOrderId } = req.body;

    // 1. Always verify HMAC signature on the server
    const isValid = verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    if (!isValid) {
      logger.warn('Payment signature mismatch', {
        orderId: razorpayOrderId,
        userId: req.user._id.toString(),
      });
      return ApiResponse.error(res, 'Payment signature verification failed', 400);
    }

    // 2. Ensure paymentId hasn't already been used for another order
    const duplicatePayment = await Order.findOne({
      razorpayPaymentId,
      _id: { $ne: dbOrderId },
    });
    if (duplicatePayment) {
      return ApiResponse.error(res, 'Duplicate payment identifier detected', 409);
    }

    // 3. Atomically finalize order & purchase
    const { order, alreadyProcessed } = await finalizePaidOrder({
      orderFilter: {
        _id: dbOrderId,
        razorpayOrderId,
        user: req.user._id,
      },
      razorpayPaymentId,
    });

    if (!order) {
      return ApiResponse.error(res, 'Order not found', 404);
    }
    if (alreadyProcessed) {
      return ApiResponse.success(res, { orderId: order._id }, 'Payment already verified');
    }

    logger.info('Payment verified and purchase recorded', {
      orderId: order._id.toString(),
      userId: req.user._id.toString(),
    });

    return ApiResponse.success(
      res,
      { orderId: order._id, pdfId: order.pdf },
      'Payment verified and PDF unlocked'
    );
  } catch (error) {
    next(error);
  }
};

const handleWebhook = async (req, res) => {
  try {
    if (!isPaymentsEnabled()) {
      return res.status(503).json({ received: false, message: 'Payments temporarily disabled' });
    }

    const signature = req.headers['x-razorpay-signature'];
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';

    if (!verifyWebhookSignature(rawBody, signature)) {
      logger.warn('Rejected Razorpay webhook with invalid signature');
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody);
    const paymentEntity = event?.payload?.payment?.entity;

    if (event.event === 'payment.captured' && paymentEntity) {
      await finalizePaidOrder({
        orderFilter: { razorpayOrderId: paymentEntity.order_id },
        razorpayPaymentId: paymentEntity.id,
      });
      logger.info('Webhook processed payment.captured', {
        razorpayOrderId: paymentEntity.order_id,
      });
    } else if (event.event === 'payment.failed' && paymentEntity) {
      await Order.findOneAndUpdate(
        { razorpayOrderId: paymentEntity.order_id, status: 'pending' },
        { $set: { status: 'failed' } }
      );
    } else if (event.event === 'refund.processed' && event?.payload?.refund?.entity) {
      const refundEntity = event.payload.refund.entity;
      await Order.findOneAndUpdate(
        { razorpayPaymentId: refundEntity.payment_id },
        { $set: { status: 'refunded' } }
      );
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    logger.error('Webhook processing error', { message: error.message });
    return res.status(500).json({ received: false });
  }
};

module.exports = {
  verifyPayment,
  handleWebhook,
};

