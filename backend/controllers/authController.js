const crypto = require('crypto');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, validatePasswordStrength, sanitizeString } = require('../utils/validators');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const fullName = sanitizeString(req.body.fullName);
  const email = sanitizeString(req.body.email).toLowerCase();
  const password = req.body.password;
  const phone = sanitizeString(req.body.phone);
  const drivingLicense = sanitizeString(req.body.drivingLicense);
  // Security: public registration only permits 'customer' or 'driver', never 'admin'
  const requestedRole = req.body.role === 'driver' ? 'driver' : 'customer';
  const driverExperienceYears =
    requestedRole === 'driver' ? Math.max(0, Number(req.body.driverExperienceYears) || 1) : 0;

  if (!fullName || fullName.length < 2) {
    throw new ApiError(400, 'Full name must be at least 2 characters.');
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  validatePasswordStrength(password);

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    fullName,
    email,
    passwordHash,
    phone,
    drivingLicense,
    role: requestedRole,
    driverStatus: requestedRole === 'driver' ? 'available' : 'available',
    driverExperienceYears,
  });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const email = sanitizeString(req.body.email).toLowerCase();
  const password = req.body.password;

  if (!isValidEmail(email) || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'blocked') {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const fullName = sanitizeString(req.body.fullName);
  const phone = sanitizeString(req.body.phone);
  const drivingLicense = sanitizeString(req.body.drivingLicense);
  const address = sanitizeString(req.body.address);

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (fullName) {
    if (fullName.length < 2) {
      throw new ApiError(400, 'Full name must be at least 2 characters.');
    }
    user.fullName = fullName;
  }
  if (req.body.phone !== undefined) user.phone = phone;
  if (req.body.drivingLicense !== undefined) user.drivingLicense = drivingLicense;
  if (req.body.address !== undefined) user.address = address;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  });
});

// PUT /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required.');
  }
  validatePasswordStrength(newPassword);

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const email = sanitizeString(req.body.email).toLowerCase();
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({ email });
  // Always return a uniform response to prevent email enumeration
  if (user) {
    const rawToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
  }

  res.status(200).json({
    success: true,
    message:
      'If an account exists with that email, password reset instructions have been prepared. Contact support or use the reset workflow.',
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
};
