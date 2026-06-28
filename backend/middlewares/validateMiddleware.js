const ApiError = require('../utils/ApiError');

const applyValidatedBody = (req, data) => {
  if (!req.body || typeof req.body !== 'object') {
    req.body = data;
    return;
  }
  Object.keys(req.body).forEach((key) => delete req.body[key]);
  Object.assign(req.body, data);
};

const validate = (schema) => (req, res, next) => {
  const result = schema(req.body);

  if (!result.success) {
    throw new ApiError(400, 'Validation failed', result.errors);
  }

  applyValidatedBody(req, result.data);
  next();
};

const validateQuery = (schema) => (req, res, next) => {
  const result = schema(req.query);

  if (!result.success) {
    throw new ApiError(400, 'Validation failed', result.errors);
  }

  req.validatedQuery = result.data;
  next();
};

module.exports = { validate, validateQuery };
