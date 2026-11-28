const { validationResult } = require('express-validator');
const ApiResponse = require('../utils/apiResponse');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return ApiResponse.error(res, formatted[0]?.message || 'Validation failed', 400, formatted);
  }
  next();
};

module.exports = validateRequest;

