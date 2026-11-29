const Car = require('../models/Car');
const Booking = require('../models/Booking');
const User = require('../models/User');
const ContactInquiry = require('../models/ContactInquiry');
const { asyncHandler } = require('../middleware/errorHandler');
const { getGlobalSettings } = require('../services/bookingService');

// GET /api/admin/dashboard
const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalCars,
    availableCars,
    rentedCars,
    maintenanceCars,
    totalCustomers,
    totalBookings,
    pendingBookings,
    openInquiries,
    revenueAgg,
    statusBreakdown,
    categoryBreakdown,
    monthlyRevenueRaw,
    recentBookings,
    topCars,
  ] = await Promise.all([
    Car.countDocuments(),
    Car.countDocuments({ availabilityStatus: 'available' }),
    Car.countDocuments({ availabilityStatus: 'rented' }),
    Car.countDocuments({ availabilityStatus: 'maintenance' }),
    User.countDocuments({ role: 'customer' }),
    Booking.countDocuments(),
    Booking.countDocuments({ bookingStatus: 'pending' }),
    ContactInquiry.countDocuments({ inquiryStatus: { $ne: 'resolved' } }),
    Booking.aggregate([
      { $match: { paymentStatus: 'paid', bookingStatus: { $nin: ['cancelled', 'rejected'] } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
    Booking.aggregate([{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }]),
    Car.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { bookingStatus: { $nin: ['cancelled', 'rejected'] } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] },
          },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Booking.find()
      .populate('car', 'name brand model images registrationNumber')
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(8),
    Car.find().sort({ totalBookings: -1 }).limit(5).select('name brand category pricePerDay totalBookings availabilityStatus'),
  ]);

  const totalRevenue = revenueAgg[0]?.totalRevenue ? Math.round(revenueAgg[0].totalRevenue * 100) / 100 : 0;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlySeries = monthlyRevenueRaw.map((item) => ({
    label: `${monthNames[item._id.month - 1]} ${String(item._id.year).slice(-2)}`,
    revenue: Math.round(item.revenue * 100) / 100,
    bookings: item.bookings,
  }));

  res.status(200).json({
    success: true,
    stats: {
      totalCars,
      availableCars,
      rentedCars,
      maintenanceCars,
      totalCustomers,
      totalBookings,
      pendingBookings,
      openInquiries,
      totalRevenue,
    },
    charts: {
      monthlySeries,
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
    },
    recentBookings,
    topCars,
  });
});

// GET /api/settings (Public subset + full for admin)
const getSettings = asyncHandler(async (_req, res) => {
  const settings = await getGlobalSettings();
  res.status(200).json({
    success: true,
    settings,
  });
});

// PUT /api/admin/settings
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getGlobalSettings();
  const allowed = [
    'taxRate',
    'serviceFee',
    'insuranceDailyRate',
    'driverDailyRate',
    'cancellationHoursBeforePickup',
    'companyName',
    'supportEmail',
    'supportPhone',
    'officeAddress',
    'heroHeadline',
    'heroSubheadline',
    'pickupLocations',
  ];

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  });

  await settings.save();

  res.status(200).json({
    success: true,
    message: 'Platform settings updated successfully.',
    settings,
  });
});

module.exports = {
  getDashboardAnalytics,
  getSettings,
  updateSettings,
};
