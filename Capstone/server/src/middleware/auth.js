const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/helpers');

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(header.split(' ')[1], config.jwtSecret);
  } catch {
    throw new AppError(401, 'Invalid or expired session token. Please log in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) throw new AppError(401, 'Account associated with this token no longer exists.');
  if (!user.isActive) throw new AppError(403, 'Your account has been deactivated.');

  req.user = user;
  next();
});

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError(403, 'Admin access required.'));
  }
  return next();
};

module.exports = { protect, requireAdmin };
