const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpire } = require('../config/env');

const signToken = (payload) =>
  jwt.sign(payload, jwtSecret, { expiresIn: jwtExpire });

const verifyToken = (token) => jwt.verify(token, jwtSecret);

module.exports = { signToken, verifyToken };
