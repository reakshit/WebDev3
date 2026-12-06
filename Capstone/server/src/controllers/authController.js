const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Address = require('../models/Address');
const { config } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/helpers');

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone, role: 'customer' });

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    token: signToken(user),
    user: user.toSafeObject(),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new AppError(403, 'Your account has been deactivated. Contact support.');
  }

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token: signToken(user),
    user: user.toSafeObject(),
  });
});

exports.logout = (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
};

exports.getMe = (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
};

exports.updateProfile = asyncHandler(async (req, res) => {
  Object.assign(req.user, {
    name: req.body.name,
    phone: req.body.phone ?? req.user.phone,
    avatarUrl: req.body.avatarUrl ?? req.user.avatarUrl,
  });
  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toSafeObject(),
  });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new AppError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  await user.save();
  res.json({ success: true, message: 'Password updated successfully.' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, reset instructions were generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  res.json({
    success: true,
    message: 'Password reset token generated (demo sandbox mode).',
    ...(config.nodeEnv !== 'production' ? { demoResetToken: rawToken } : {}),
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetTokenHash +resetTokenExpiresAt');

  if (!user) throw new AppError(400, 'Reset token is invalid or has expired.');

  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  res.json({ success: true, message: 'Password reset successful. Please sign in.' });
});

exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });
  res.json({ success: true, addresses });
});

exports.createAddress = asyncHandler(async (req, res) => {
  const count = await Address.countDocuments({ userId: req.user._id });
  const isDefault = Boolean(req.body.isDefault) || count === 0;
  if (isDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({ ...req.body, userId: req.user._id, isDefault });
  res.status(201).json({ success: true, message: 'Address saved successfully.', address });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, userId: req.user._id });
  if (!address) throw new AppError(404, 'Address not found.');

  if (req.body.isDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  }
  Object.assign(address, req.body);
  await address.save();

  res.json({ success: true, message: 'Address updated successfully.', address });
});

exports.setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, userId: req.user._id });
  if (!address) throw new AppError(404, 'Address not found.');

  await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  address.isDefault = true;
  await address.save();

  res.json({ success: true, message: 'Default delivery address updated.', address });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!address) throw new AppError(404, 'Address not found.');

  if (address.isDefault) {
    const fallback = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (fallback) {
      fallback.isDefault = true;
      await fallback.save();
    }
  }
  res.json({ success: true, message: 'Address deleted successfully.' });
});
