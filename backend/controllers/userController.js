const User = require('../models/User');
const Booking = require('../models/Booking');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, validatePasswordStrength, sanitizeString } = require('../utils/validators');

// POST /api/users/drivers (Admin creates a driver account)
const createDriver = asyncHandler(async (req, res) => {
  const fullName = sanitizeString(req.body.fullName);
  const email = sanitizeString(req.body.email).toLowerCase();
  const password = req.body.password;
  const phone = sanitizeString(req.body.phone);
  const drivingLicense = sanitizeString(req.body.drivingLicense);
  const driverExperienceYears = Math.max(0, Number(req.body.driverExperienceYears) || 2);

  if (!fullName || fullName.length < 2) {
    throw new ApiError(400, 'Driver full name is required.');
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  validatePasswordStrength(password);

  const exists = await User.findOne({ email });
  if (exists) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const driver = await User.create({
    fullName,
    email,
    passwordHash,
    phone,
    drivingLicense,
    driverExperienceYears,
    role: 'driver',
    driverStatus: 'available',
    status: 'active',
  });

  res.status(201).json({
    success: true,
    message: 'Driver account created successfully.',
    user: driver.toSafeJSON(),
  });
});

// GET /api/users (Admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role && req.query.role !== 'All') {
    filter.role = req.query.role;
  }
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  const users = await User.find(filter).sort({ createdAt: -1 });

  // Attach booking count and total spend per user
  const bookingStats = await Booking.aggregate([
    {
      $group: {
        _id: '$user',
        totalBookings: { $sum: 1 },
        totalSpent: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(bookingStats.map((s) => [s._id.toString(), s]));

  const enrichedUsers = users.map((u) => {
    const stat = statsMap.get(u._id.toString()) || { totalBookings: 0, totalSpent: 0 };
    return {
      ...u.toSafeJSON(),
      totalBookings: stat.totalBookings,
      totalSpent: Math.round(stat.totalSpent * 100) / 100,
    };
  });

  res.status(200).json({
    success: true,
    count: enrichedUsers.length,
    users: enrichedUsers,
  });
});

// GET /api/users/:id/bookings (Admin)
const getUserBookingHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const bookings = await Booking.find({ user: user._id })
    .populate('car', 'name brand model year category pricePerDay images')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    user: user.toSafeJSON(),
    bookings,
  });
});

// PATCH /api/users/:id/status (Admin)
const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'blocked'].includes(status)) {
    throw new ApiError(400, 'Status must be "active" or "blocked".');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot block or deactivate your own admin account.');
  }

  user.status = status;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User account ${status === 'blocked' ? 'blocked' : 'activated'} successfully.`,
    user: user.toSafeJSON(),
  });
});

module.exports = {
  createDriver,
  getAllUsers,
  getUserBookingHistory,
  updateUserStatus,
};
