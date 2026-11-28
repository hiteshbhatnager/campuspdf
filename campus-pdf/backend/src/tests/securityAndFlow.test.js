process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_minimum_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_minimum_32_characters_long';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_12345';
process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_12345';
process.env.AWS_ACCESS_KEY_ID = 'test_aws_key';
process.env.AWS_SECRET_ACCESS_KEY = 'test_aws_secret';
process.env.AWS_REGION = 'ap-south-1';
process.env.AWS_BUCKET_NAME = 'campuspdf-private-test';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const mongoose = require('mongoose');

jest.mock('../models/User');
jest.mock('../models/PDF');
jest.mock('../models/Order');
jest.mock('../models/Purchase');
jest.mock('../models/DownloadLog');
jest.mock('../services/s3Service', () => ({
  isStorageConfigured: jest.fn(() => true),
  uploadPrivateObject: jest.fn(),
  getSignedDownloadUrl: jest.fn().mockResolvedValue({
    url: 'https://campuspdf-private-test.s3.ap-south-1.amazonaws.com/pdfs/mock.pdf?X-Amz-Expires=90',
    expiresIn: 90,
  }),
  getSignedPreviewUrl: jest.fn(),
  getObjectStream: jest.fn(),
  deletePrivateObject: jest.fn(),
}));

const User = require('../models/User');
const PDF = require('../models/PDF');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const DownloadLog = require('../models/DownloadLog');
const { verifyMagicBytes } = require('../middleware/uploadMiddleware');
const { verifyPaymentSignature, verifyWebhookSignature } = require('../services/razorpayService');
const app = require('../app');

const studentId = '65a1b2c3d4e5f60718293a01';
const pdfId = '65a1b2c3d4e5f60718293b01';
const dbOrderId = '65a1b2c3d4e5f60718293c01';

const studentToken = jwt.sign(
  { userId: studentId, role: 'student' },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: '15m' }
);

describe('Payments, Webhooks, Private Downloads, and Upload Security', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: studentId,
        name: 'Aarav',
        email: 'aarav@college.edu',
        role: 'student',
        isActive: true,
      }),
    });
  });

  test('verifyPaymentSignature validates genuine HMAC and rejects tampered signature', () => {
    const orderId = 'order_Test123';
    const paymentId = 'pay_Test456';
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyPaymentSignature(orderId, paymentId, validSig)).toBe(true);
    expect(verifyPaymentSignature(orderId, paymentId, '0'.repeat(validSig.length))).toBe(false);
  });

  test('POST /api/v1/payments/verify rejects forged frontend payment signature', async () => {
    const res = await request(app)
      .post('/api/v1/payments/verify')
      .set('Cookie', [`accessToken=${studentToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .send({
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'forged_signature',
        dbOrderId,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Order.findOneAndUpdate).not.toHaveBeenCalled();
  });

  test('POST /api/v1/payments/verify unlocks PDF only after server-side HMAC verification', async () => {
    const razorpayOrderId = 'order_Real123';
    const razorpayPaymentId = 'pay_Real456';
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    Order.findOne.mockResolvedValue(null); // no duplicate paymentId
    const mockSession = {
      withTransaction: jest.fn(async (fn) => fn()),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession);

    Order.findOneAndUpdate.mockResolvedValue({
      _id: dbOrderId,
      user: studentId,
      pdf: pdfId,
      razorpayOrderId,
      status: 'paid',
    });
    Purchase.findOne.mockResolvedValue(null);
    Purchase.create.mockResolvedValue([{ _id: 'p1' }]);
    PDF.findByIdAndUpdate.mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/payments/verify')
      .set('Cookie', [`accessToken=${studentToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .send({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature: validSig,
        dbOrderId,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Purchase.create).toHaveBeenCalled();
  });

  test('POST /api/v1/payments/webhook rejects invalid webhook signature', async () => {
    const payload = JSON.stringify({ event: 'payment.captured' });
    expect(verifyWebhookSignature(payload, 'bad_sig')).toBe(false);

    const res = await request(app)
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad_sig')
      .send(payload);

    expect(res.status).toBe(400);
  });

  test('GET /api/v1/downloads/:pdfId denies unauthenticated and unpurchased requests', async () => {
    const unauth = await request(app).get(`/api/v1/downloads/${pdfId}`);
    expect(unauth.status).toBe(401);

    Purchase.findOne.mockResolvedValue(null);
    const forbidden = await request(app)
      .get(`/api/v1/downloads/${pdfId}`)
      .set('Cookie', [`accessToken=${studentToken}`]);

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.message).toMatch(/not purchased/i);
  });

  test('GET /api/v1/downloads/:pdfId issues short-lived signed URL & records DownloadLog when purchased', async () => {
    Purchase.findOne.mockResolvedValue({ _id: 'purchase1', user: studentId, pdf: pdfId });
    PDF.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: pdfId,
        title: 'Operating Systems Notes',
        storageKey: 'pdfs/private-uuid.pdf',
      }),
    });
    DownloadLog.create.mockResolvedValue({});
    PDF.findByIdAndUpdate.mockResolvedValue({});

    const res = await request(app)
      .get(`/api/v1/downloads/${pdfId}`)
      .set('Cookie', [`accessToken=${studentToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.data.downloadUrl).toContain('X-Amz-Expires=90');
    expect(res.body.data.expiresIn).toBe(90);
    expect(DownloadLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ user: studentId, pdf: pdfId })
    );
  });

  test('NoSQL injection keys in query parameters are rejected', async () => {
    const res = await request(app).get('/api/v1/pdfs?price[$gt]=0');
    expect(res.status).toBe(400);
  });

  test('verifyMagicBytes checks genuine PDF header vs spoofed executable/text buffer', () => {
    const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>', 'ascii');
    const spoofed = Buffer.from('MZ\x90\x00This is an exe disguised as pdf', 'ascii');

    expect(verifyMagicBytes(validPdf, 'pdf')).toBe(true);
    expect(verifyMagicBytes(spoofed, 'pdf')).toBe(false);
  });
});

