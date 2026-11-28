require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const { handleWebhook } = require('./controllers/paymentController');
const mongoSanitize = require('./middleware/sanitize');
const csrfProtection = require('./middleware/csrf');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const logger = require('./utils/logger');

const app = express();

app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Explicit frontend origin(s) CORS (supports comma-separated URLs for Vercel preview/prod + localhost)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(Object.assign(new Error('Not allowed by CORS'), { statusCode: 403 }));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    exposedHeaders: ['X-CSRF-Token'],
  })
);

// Razorpay webhook requires raw Buffer body BEFORE express.json()
app.post('/api/v1/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook);

// Body & cookie parsers
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(cookieParser(process.env.COOKIE_SECRET));

// Request logging (never logs bodies/tokens)
if (process.env.NODE_ENV !== 'test') {
  app.use(
    morgan(':method :url :status :response-time ms', {
      stream: { write: (msg) => logger.info(msg.trim()) },
    })
  );
}

// Security middlewares
app.use(mongoSanitize);
app.use('/api/', apiLimiter);
app.use(csrfProtection);

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'CampusPDF API is running',
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// REST API v1 routes
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/users', require('./routes/userRoutes'));
app.use('/api/v1/pdfs', require('./routes/pdfRoutes'));
app.use('/api/v1/orders', require('./routes/orderRoutes'));
app.use('/api/v1/payments', require('./routes/paymentRoutes'));
app.use('/api/v1/purchases', require('./routes/purchaseRoutes'));
app.use('/api/v1/downloads', require('./routes/downloadRoutes'));
app.use('/api/v1/admin', require('./routes/adminRoutes'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;

