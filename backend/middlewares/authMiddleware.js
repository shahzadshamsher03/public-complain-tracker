const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');

  req.user = user;
  next();
});

const authorize = (...roles) =>
  asyncHandler(async (req, res, next) => {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action');
    }
    next();
  });

const activeAdminOnly = asyncHandler(async (req, res, next) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  if (req.user.role === 'admin' && !req.user.activeAdmin) {
    throw new ApiError(403, 'Administrative access has been transferred. This action is restricted to the active administrator.');
  }
  next();
});

module.exports = { protect, authorize, activeAdminOnly };
