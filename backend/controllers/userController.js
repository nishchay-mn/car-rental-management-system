const User = require('../models/User');
const Booking = require('../models/Booking');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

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
  getAllUsers,
  getUserBookingHistory,
  updateUserStatus,
};
