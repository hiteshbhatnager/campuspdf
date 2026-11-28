const ApiResponse = require('../utils/apiResponse');

const hasProhibitedKeys = (value) => {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(hasProhibitedKeys);
  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith('$') || k.includes('$') || k.includes('.')) return true;
    if (hasProhibitedKeys(v)) return true;
  }
  return false;
};

const stripDangerousKeys = (value) => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(stripDangerousKeys);
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith('$') || k.includes('.')) continue;
    clean[k] = stripDangerousKeys(v);
  }
  return clean;
};

/**
 * Prevents NoSQL / MongoDB operator injection across body, params, and query.
 * Express 5 defines req.query as a read-only getter, so we reject prohibited
 * query keys cleanly while sanitizing mutable req.body and req.params.
 */
const mongoSanitize = (req, res, next) => {
  if (req.query && hasProhibitedKeys(req.query)) {
    return ApiResponse.error(res, 'Invalid query parameters', 400);
  }

  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }

  if (req.params && typeof req.params === 'object') {
    req.params = stripDangerousKeys(req.params);
  }

  next();
};

module.exports = mongoSanitize;
