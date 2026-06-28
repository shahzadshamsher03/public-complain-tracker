const { sanitize: mongoSanitizeData } = require('express-mongo-sanitize');
const { clean: xssCleanData } = require('xss-clean/lib/xss');

const mutateInPlace = (target, cleaner) => {
  if (!target || typeof target !== 'object') return;

  const cleaned = cleaner(target);

  if (cleaned === target) return;

  if (Array.isArray(target)) {
    target.length = 0;
    cleaned.forEach((item) => target.push(item));
    return;
  }

  Object.keys(target).forEach((key) => delete target[key]);
  Object.assign(target, cleaned);
};

const applyMongoSanitize = (req, res, next) => {
  if (req.body) mongoSanitizeData(req.body);
  if (req.params) mongoSanitizeData(req.params);
  if (req.query) mongoSanitizeData(req.query);
  next();
};

const applyXssClean = (req, res, next) => {
  if (req.body) mutateInPlace(req.body, xssCleanData);
  if (req.params) mutateInPlace(req.params, xssCleanData);
  if (req.query) mutateInPlace(req.query, xssCleanData);
  next();
};

module.exports = { applyMongoSanitize, applyXssClean };
