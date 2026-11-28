process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_minimum_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_minimum_32_characters_long';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_12345';
process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_12345';
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
process.env.CLOUDINARY_API_KEY = 'test_api_key';
process.env.CLOUDINARY_API_SECRET = 'test_api_secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

jest.mock('../models/User');
jest.mock('../models/RefreshToken');
jest.mock('../models/PDF');
jest.mock('../models/Purchase');
jest.mock('../models/Order');
jest.mock('../models/DownloadLog');

const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const app = require('../app');

const studentId = '65a1b2c3d4e5f60718293a01';
const adminId = '65a1b2c3d4e5f60718293a02';

const makeUserDoc = (overrides = {}) => {
  const doc = {
    _id: studentId,
    name: 'Aarav Sharma',
    email: 'aarav@college.edu',
    role: 'student',
    isActive: true,
    comparePassword: jest.fn().mockResolvedValue(true),
    toSafeObject: jest.fn(function () {
      return {
        _id: this._id,
        name: this.name,
        email: this.email,
        role: this.role,
        isActive: this.isActive,
      };
    }),
    ...overrides,
  };
  return doc;
};

describe('Authentication, Cookies, CSRF, and Authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    RefreshToken.create.mockResolvedValue({ _id: 'rt1' });
    RefreshToken.updateOne.mockResolvedValue({ modifiedCount: 1 });
  });

  test('GET /api/v1/auth/csrf issues readable csrfToken cookie', async () => {
    const res = await request(app).get('/api/v1/auth/csrf');
    expect(res.status).toBe(200);
    expect(res.body.data.csrfToken).toBeTruthy();
    const cookies = res.headers['set-cookie'];
    expect(cookies.some((c) => c.startsWith('csrfToken='))).toBe(true);
  });

  test('POST /api/v1/auth/register rejects weak password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test', email: 'test@college.edu', password: 'weak' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/auth/register creates student and sets HttpOnly auth cookies', async () => {
    User.findOne.mockResolvedValue(null);
    const created = makeUserDoc();
    User.create.mockResolvedValue(created);

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Aarav Sharma', email: 'aarav@college.edu', password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.password).toBeUndefined();
    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((c) => c.startsWith('accessToken=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refreshToken=') && c.includes('HttpOnly'))).toBe(true);
  });

  test('POST /api/v1/auth/login rejects invalid credentials', async () => {
    const userDoc = makeUserDoc({ comparePassword: jest.fn().mockResolvedValue(false) });
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(userDoc) });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav@college.edu', password: 'WrongPassword1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/v1/auth/me requires valid accessToken cookie', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const token = jwt.sign({ userId: studentId, role: 'student' }, process.env.JWT_ACCESS_SECRET, {
      expiresIn: '15m',
    });
    const studentDoc = makeUserDoc();
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(studentDoc) });

    const authed = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`accessToken=${token}`]);

    expect(authed.status).toBe(200);
    expect(authed.body.data.user.email).toBe('aarav@college.edu');
  });

  test('POST /api/v1/auth/logout revokes refresh session and clears cookies', async () => {
    const rawRefresh = 'sample_refresh_token';
    const expectedHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [`refreshToken=${rawRefresh}`, 'csrfToken=csrf123'])
      .set('X-CSRF-Token', 'csrf123');

    expect(res.status).toBe(200);
    expect(RefreshToken.updateOne).toHaveBeenCalledWith(
      { hashedToken: expectedHash },
      expect.objectContaining({ revokedAt: expect.any(Date) })
    );
  });

  test('CSRF middleware blocks state-changing authenticated request without X-CSRF-Token', async () => {
    const token = jwt.sign({ userId: studentId, role: 'student' }, process.env.JWT_ACCESS_SECRET);
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', [`accessToken=${token}`, 'csrfToken=valid_csrf'])
      .send({ pdfId: '65a1b2c3d4e5f60718293b01' });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/CSRF/i);
  });

  test('Role-based authorization blocks student from /api/v1/admin/dashboard', async () => {
    const token = jwt.sign({ userId: studentId, role: 'student' }, process.env.JWT_ACCESS_SECRET);
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(makeUserDoc()) });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Cookie', [`accessToken=${token}`]);

    expect(res.status).toBe(403);
  });

  test('Role-based authorization allows admin access to /api/v1/admin/users', async () => {
    const token = jwt.sign({ userId: adminId, role: 'admin' }, process.env.JWT_ACCESS_SECRET);
    const adminDoc = makeUserDoc({ _id: adminId, role: 'admin', email: 'admin@campuspdf.in' });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(adminDoc) });
    User.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    });
    User.countDocuments.mockResolvedValue(0);
    const Purchase = require('../models/Purchase');
    Purchase.aggregate.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/v1/admin/users')
      .set('Cookie', [`accessToken=${token}`]);

    expect(res.status).toBe(200);
  });

  test('CORS allows configured origin with exposed X-CSRF-Token header and rejects unknown origins', async () => {
    const okRes = await request(app)
      .get('/api/v1/auth/csrf')
      .set('Origin', 'http://localhost:5173');

    expect(okRes.status).toBe(200);
    expect(okRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(okRes.headers['access-control-allow-credentials']).toBe('true');
    expect(okRes.headers['access-control-expose-headers']).toContain('X-CSRF-Token');
    expect(okRes.headers['x-csrf-token']).toBeTruthy();

    const blockedRes = await request(app)
      .get('/api/v1/auth/csrf')
      .set('Origin', 'https://untrusted.example.com');

    expect(blockedRes.status).toBe(403);
  });

  test('Production auth cookies set SameSite=None and Secure for cross-origin Vercel/Render', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSameSite = process.env.COOKIE_SAME_SITE;
    process.env.NODE_ENV = 'production';
    delete process.env.COOKIE_SAME_SITE;
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(makeUserDoc()) });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav@college.edu', password: 'Password123' });

    process.env.NODE_ENV = prevEnv;
    if (prevSameSite !== undefined) process.env.COOKIE_SAME_SITE = prevSameSite;

    expect(res.status).toBe(200);
    const cookies = res.headers['set-cookie'] || [];
    const accessCookie = cookies.find((c) => c.startsWith('accessToken='));
    expect(accessCookie).toContain('HttpOnly');
    expect(accessCookie).toContain('Secure');
    expect(accessCookie).toContain('SameSite=None');
  });

  test('OPTIONS preflight allows production and preview Vercel origins with credentials, methods, and headers', async () => {
    const origins = [
      'https://campuspdf.vercel.app',
      'https://campuspdf-hhjquz1l5-hitesh24.vercel.app',
    ];

    for (const vercelOrigin of origins) {
      const res = await request(app)
        .options('/api/v1/auth/login')
        .set('Origin', vercelOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type, Authorization, X-CSRF-Token');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(vercelOrigin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
      expect(res.headers['access-control-allow-methods']).toContain('OPTIONS');
      expect(res.headers['access-control-allow-headers']).toContain('Authorization');
      expect(res.headers['access-control-allow-headers']).toContain('X-CSRF-Token');
    }
  });
});
