const Razorpay = require('razorpay');
const crypto = require('crypto');

let razorpayInstance = null;

const isRazorpayConfigured = () => {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
};

const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw Object.assign(
      new Error('Razorpay payment gateway is not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'),
      { statusCode: 503 }
    );
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
};

const createRazorpayOrder = async (amountInInr, receipt, notes = {}) => {
  const client = getRazorpayClient();
  const amountPaise = Math.round(Number(amountInInr) * 100);
  if (amountPaise < 100) {
    throw Object.assign(new Error('Minimum order amount is ₹1'), { statusCode: 400 });
  }

  return client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes,
  });
};

const timingSafeHexEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const verifyPaymentSignature = (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  if (!process.env.RAZORPAY_KEY_SECRET) return false;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return timingSafeHexEqual(expectedSignature, razorpaySignature);
};

const verifyWebhookSignature = (rawPayload, signature) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawPayload)
    .digest('hex');

  return timingSafeHexEqual(expectedSignature, signature);
};

module.exports = {
  isRazorpayConfigured,
  createRazorpayOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
};

