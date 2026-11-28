process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_minimum_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_minimum_32_characters_long';
process.env.COOKIE_SECRET = 'test_cookie_secret_minimum_32_characters_long';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_12345';
process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_12345';
process.env.PAYMENTS_ENABLED = 'true';
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
process.env.CLOUDINARY_API_KEY = 'test_api_key';
process.env.CLOUDINARY_API_SECRET = 'test_api_secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { Readable } = require('stream');
const { PDFDocument } = require('pdf-lib');

jest.mock('../models/User');
jest.mock('../models/PDF');
jest.mock('../models/Order');
jest.mock('../models/Purchase');
jest.mock('../models/DownloadLog');

jest.mock('../services/cloudinaryService', () => {
  const actual = jest.requireActual('../services/cloudinaryService');
  return {
    ...actual,
    isStorageConfigured: jest.fn(() => true),
    uploadPrivatePDF: jest.fn(),
    uploadCoverImage: jest.fn(),
    fetchPrivatePDFStream: jest.fn(),
    deleteAsset: jest.fn().mockResolvedValue(undefined),
  };
});

const User = require('../models/User');
const PDF = require('../models/PDF');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const DownloadLog = require('../models/DownloadLog');
const cloudinaryService = require('../services/cloudinaryService');
const { verifyMagicBytes } = require('../middleware/uploadMiddleware');
const { verifyPaymentSignature, verifyWebhookSignature } = require('../services/razorpayService');
const app = require('../app');

const studentId = '65a1b2c3d4e5f60718293a01';
const otherStudentId = '65a1b2c3d4e5f60718293a99';
const adminId = '65a1b2c3d4e5f60718293a02';
const pdfId = '65a1b2c3d4e5f60718293b01';
const dbOrderId = '65a1b2c3d4e5f60718293c01';

const studentToken = jwt.sign(
  { userId: studentId, role: 'student' },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: '15m' }
);

const otherStudentToken = jwt.sign(
  { userId: otherStudentId, role: 'student' },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: '15m' }
);

const adminToken = jwt.sign(
  { userId: adminId, role: 'admin' },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: '15m' }
);

async function buildSamplePdfBuffer() {
  const doc = await PDFDocument.create();
  doc.addPage([400, 400]);
  return Buffer.from(await doc.save());
}

describe('Payments, Cloudinary Private PDF Storage, Preview, and Download Security', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockImplementation((id) => ({
      select: jest.fn().mockResolvedValue(
        id === adminId
          ? { _id: adminId, name: 'Admin', email: 'admin@campuspdf.in', role: 'admin', isActive: true }
          : { _id: id, name: 'Student', email: 'student@college.edu', role: 'student', isActive: true }
      ),
    }));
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

    Order.findOne.mockResolvedValue(null);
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

  test('Admin upload stores PDF + watermarked preview as private raw resources and cover as image', async () => {
    const pdfBuf = await buildSamplePdfBuffer();
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

    cloudinaryService.uploadPrivatePDF
      .mockResolvedValueOnce({ publicId: 'campuspdf/pdfs/u1.pdf', bytes: pdfBuf.length })
      .mockResolvedValueOnce({ publicId: 'campuspdf/previews/p1.pdf', bytes: 500 });
    cloudinaryService.uploadCoverImage.mockResolvedValueOnce({
      publicId: 'campuspdf/thumbnails/t1',
      secureUrl: 'https://res.cloudinary.com/test_cloud/image/upload/campuspdf/thumbnails/t1.png',
    });

    PDF.create.mockResolvedValue({ _id: pdfId });
    PDF.findById.mockResolvedValue({
      _id: pdfId,
      title: 'OS Notes',
      thumbnail: 'https://res.cloudinary.com/test_cloud/image/upload/campuspdf/thumbnails/t1.png',
    });

    const res = await request(app)
      .post('/api/v1/admin/pdfs')
      .set('Cookie', [`accessToken=${adminToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .field('title', 'OS Notes')
      .field('description', 'Operating Systems complete guide')
      .field('subject', 'Operating Systems')
      .field('course', 'B.Tech CSE')
      .field('semester', '5')
      .field('price', '49')
      .attach('pdf', pdfBuf, { filename: 'os.pdf', contentType: 'application/pdf' })
      .attach('thumbnail', pngBuf, { filename: 'cover.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(cloudinaryService.uploadPrivatePDF).toHaveBeenNthCalledWith(1, pdfBuf, 'campuspdf/pdfs');
    expect(cloudinaryService.uploadPrivatePDF).toHaveBeenNthCalledWith(
      2,
      expect.any(Buffer),
      'campuspdf/previews'
    );
    expect(cloudinaryService.uploadCoverImage).toHaveBeenCalledWith(pngBuf);
    expect(res.body.data.pdf.storageKey).toBeUndefined();
  });

  test('Admin replace PDF deletes old private raw assets and uploads new private raw assets', async () => {
    const newPdfBuf = await buildSamplePdfBuffer();
    const existingDoc = {
      _id: pdfId,
      title: 'OS Notes',
      storageKey: 'campuspdf/pdfs/old.pdf',
      previewKey: 'campuspdf/previews/old-prev.pdf',
      thumbnailKey: '',
      save: jest.fn().mockResolvedValue(true),
    };

    PDF.findById
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue(existingDoc) })
      .mockResolvedValueOnce({ _id: pdfId, title: 'OS Notes v2' });

    cloudinaryService.uploadPrivatePDF
      .mockResolvedValueOnce({ publicId: 'campuspdf/pdfs/new.pdf', bytes: newPdfBuf.length })
      .mockResolvedValueOnce({ publicId: 'campuspdf/previews/new-prev.pdf', bytes: 450 });

    const res = await request(app)
      .put(`/api/v1/admin/pdfs/${pdfId}`)
      .set('Cookie', [`accessToken=${adminToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .field('title', 'OS Notes v2')
      .attach('pdf', newPdfBuf, { filename: 'os-v2.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(existingDoc.storageKey).toBe('campuspdf/pdfs/new.pdf');
    expect(existingDoc.previewKey).toBe('campuspdf/previews/new-prev.pdf');
    expect(cloudinaryService.deleteAsset).toHaveBeenCalledWith('campuspdf/pdfs/old.pdf', 'raw', 'private');
    expect(cloudinaryService.deleteAsset).toHaveBeenCalledWith(
      'campuspdf/previews/old-prev.pdf',
      'raw',
      'private'
    );
  });

  test('Admin delete removes raw private PDF, preview, and cover image from Cloudinary', async () => {
    PDF.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: pdfId,
        storageKey: 'campuspdf/pdfs/u1.pdf',
        previewKey: 'campuspdf/previews/p1.pdf',
        thumbnailKey: 'campuspdf/thumbnails/t1',
      }),
    });
    PDF.findByIdAndDelete.mockResolvedValue({});

    const res = await request(app)
      .delete(`/api/v1/admin/pdfs/${pdfId}`)
      .set('Cookie', [`accessToken=${adminToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1');

    expect(res.status).toBe(200);
    expect(cloudinaryService.deleteAsset).toHaveBeenCalledWith('campuspdf/pdfs/u1.pdf', 'raw', 'private');
    expect(cloudinaryService.deleteAsset).toHaveBeenCalledWith('campuspdf/previews/p1.pdf', 'raw', 'private');
    expect(cloudinaryService.deleteAsset).toHaveBeenCalledWith('campuspdf/thumbnails/t1', 'image', 'upload');
  });

  test('Safe PDF preview issues signed preview stream URL and streams only previewKey', async () => {
    PDF.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: pdfId,
        title: 'OS Notes',
        pageCount: 12,
        previewExcerpt: 'Unit 1 overview',
        previewKey: 'campuspdf/previews/p1.pdf',
      }),
    });

    const metaRes = await request(app).get(`/api/v1/pdfs/${pdfId}/preview`);
    expect(metaRes.status).toBe(200);
    expect(metaRes.body.data.previewUrl).toContain(`/api/v1/pdfs/${pdfId}/preview/file?`);
    expect(metaRes.body.data.previewUrl).not.toContain('cloudinary.com');

    const parsedUrl = new URL(metaRes.body.data.previewUrl);
    cloudinaryService.fetchPrivatePDFStream.mockResolvedValue({
      stream: Readable.from(Buffer.from('%PDF-1.7 preview', 'ascii')),
      contentLength: '16',
    });

    const fileRes = await request(app).get(`${parsedUrl.pathname}${parsedUrl.search}`);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers['content-type']).toContain('application/pdf');
    expect(fileRes.headers['content-disposition']).toContain('inline');
    expect(cloudinaryService.fetchPrivatePDFStream).toHaveBeenCalledWith(
      'campuspdf/previews/p1.pdf',
      60,
      false
    );

    // Tampered preview signature must fail
    const badRes = await request(app).get(
      `/api/v1/pdfs/${pdfId}/preview/file?expires=${parsedUrl.searchParams.get('expires')}&sig=tampered`
    );
    expect(badRes.status).toBe(403);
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

  test('Download link is user-bound and streams private Cloudinary PDF only to verified purchaser', async () => {
    Purchase.findOne.mockImplementation(({ user }) =>
      Promise.resolve(user === studentId ? { _id: 'purchase1', user: studentId, pdf: pdfId } : null)
    );
    PDF.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: pdfId,
        title: 'Operating Systems Notes',
        storageKey: 'campuspdf/pdfs/private-uuid.pdf',
      }),
    });
    DownloadLog.create.mockResolvedValue({});
    PDF.findByIdAndUpdate.mockResolvedValue({});

    const linkRes = await request(app)
      .get(`/api/v1/downloads/${pdfId}`)
      .set('Cookie', [`accessToken=${studentToken}`]);

    expect(linkRes.status).toBe(200);
    expect(linkRes.body.data.expiresIn).toBe(90);
    expect(linkRes.body.data.downloadUrl).toContain(`/api/v1/downloads/${pdfId}/file?`);
    expect(linkRes.body.data.downloadUrl).not.toContain('cloudinary.com');
    expect(DownloadLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ user: studentId, pdf: pdfId })
    );

    const parsedUrl = new URL(linkRes.body.data.downloadUrl);

    // Another authenticated student cannot use the link even with the exact token
    const stolenRes = await request(app)
      .get(`${parsedUrl.pathname}${parsedUrl.search}`)
      .set('Cookie', [`accessToken=${otherStudentToken}`]);
    expect(stolenRes.status).toBe(403);

    // Original verified purchaser receives streamed PDF attachment
    cloudinaryService.fetchPrivatePDFStream.mockResolvedValue({
      stream: Readable.from(Buffer.from('%PDF-1.7 full-content', 'ascii')),
      contentLength: '21',
    });

    const streamRes = await request(app)
      .get(`${parsedUrl.pathname}${parsedUrl.search}`)
      .set('Cookie', [`accessToken=${studentToken}`]);

    expect(streamRes.status).toBe(200);
    expect(streamRes.headers['content-type']).toContain('application/pdf');
    expect(streamRes.headers['content-disposition']).toContain('attachment');
    expect(streamRes.headers['cache-control']).toContain('no-store');
    expect(cloudinaryService.fetchPrivatePDFStream).toHaveBeenCalledWith(
      'campuspdf/pdfs/private-uuid.pdf',
      60,
      true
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

  test('Orders and payment verification return 503 when PAYMENTS_ENABLED is false', async () => {
    const prev = process.env.PAYMENTS_ENABLED;
    process.env.PAYMENTS_ENABLED = 'false';

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', [`accessToken=${studentToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .send({ pdfId });

    const verifyRes = await request(app)
      .post('/api/v1/payments/verify')
      .set('Cookie', [`accessToken=${studentToken}`, 'csrfToken=c1'])
      .set('X-CSRF-Token', 'c1')
      .send({
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'sig',
        dbOrderId,
      });

    process.env.PAYMENTS_ENABLED = prev;

    expect(orderRes.status).toBe(503);
    expect(verifyRes.status).toBe(503);
  });
});
