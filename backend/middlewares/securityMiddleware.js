const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { applyMongoSanitize, applyXssClean } = require('./sanitizeMiddleware');
const { clientUrl, rateLimit: rateLimitConfig, nodeEnv } = require('../config/env');

const applySecurityMiddleware = (app) => {
  app.use(helmet());

  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  const limiter = rateLimit({
    windowMs: rateLimitConfig.windowMs,
    max: rateLimitConfig.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      statusCode: 429,
      message: 'Too many requests, please try again later',
    },
  });

  app.use('/api', limiter);

  app.use(applyMongoSanitize);
  app.use(applyXssClean);
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: nodeEnv === 'development' ? 50 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many authentication attempts, please try again later',
  },
});

module.exports = { applySecurityMiddleware, authLimiter };
