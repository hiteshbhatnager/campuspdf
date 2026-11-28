const EXACT_VERCEL_ORIGINS = [
  'https://campuspdf.vercel.app',
  'https://campuspdf-hhjquz1l5-hitesh24.vercel.app',
];

const parseOrigins = (raw = '') =>
  raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const getAllowedOrigins = () => {
  const fromEnv = [
    ...parseOrigins(process.env.FRONTEND_URL),
    ...parseOrigins(process.env.FRONTEND_PREVIEW_URL),
  ];

  const defaults = [...EXACT_VERCEL_ORIGINS];
  if (process.env.NODE_ENV !== 'production') {
    defaults.push('http://localhost:5173');
  }

  return Array.from(new Set([...fromEnv, ...defaults]));
};

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (getAllowedOrigins().includes(normalized)) {
      return callback(null, true);
    }
    return callback(Object.assign(new Error('Not allowed by CORS'), { statusCode: 403 }));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  exposedHeaders: ['X-CSRF-Token'],
  optionsSuccessStatus: 204,
};

module.exports = { getAllowedOrigins, corsOptions };
