const Booking = require('../models/Booking');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { syncCarAvailability } = require('../services/bookingService');

// GET /api/driver/dashboard
const getDriverDashboard = asyncHandler(async (req, res) => {
  const driverId = req.user._id;

  const trips = await Booking.find({ assignedDriver: driverId })
    .populate('car', 'name brand model year category images registrationNumber location transmission')
    .populate('user', 'fullName email phone')
    .sort({ pickupDateTime: 1 });

  const upcomingTrips = trips.filter((t) => ['pending', 'approved'].includes(t.bookingStatus));
  const activeTrips = trips.filter((t) => t.bookingStatus === 'rented');
  const completedTrips = trips.filter((t) => t.bookingStatus === 'returned');

  const driverPayout = completedTrips.reduce(
    (sum, t) => sum + (t.priceBreakdown?.driverFee || t.rentalDays * 35),
    0
  );

  res.status(200).json({
    success: true,
    driver: req.user.toSafeJSON(),
    stats: {
      totalAssigned: trips.length,
      upcomingCount: upcomingTrips.length,
      activeCount: activeTrips.length,
      completedCount: completedTrips.length,
      totalEarnings: Math.round(driverPayout * 100) / 100,
    },
    trips,
  });
});

// PATCH /api/driver/availability
const updateDriverAvailability = asyncHandler(async (req, res) => {
  const { driverStatus } = req.body;
  if (!['available', 'on_trip', 'offline'].includes(driverStatus)) {
    throw new ApiError(400, 'Invalid driver status. Use available, on_trip, or offline.');
  }

  const driver = await User.findById(req.user._id);
  driver.driverStatus = driverStatus;
  await driver.save();

  res.status(200).json({
    success: true,
    message: `Duty status updated to ${driverStatus.replace('_', ' ')}.`,
    driver: driver.toSafeJSON(),
  });
});

// PATCH /api/driver/trips/:id/status
const updateDriverTripStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!['rented', 'returned'].includes(status)) {
    throw new ApiError(400, 'Drivers can transition assigned trips to "rented" or "returned".');
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Trip booking not found.');
  }

  if (!booking.assignedDriver || booking.assignedDriver.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'This trip is not assigned to your driver account.');
  }

  if (status === 'rented' && booking.bookingStatus !== 'approved') {
    throw new ApiError(400, 'Trip must be approved by dispatch before starting pickup.');
  }
  if (status === 'returned' && booking.bookingStatus !== 'rented') {
    throw new ApiError(400, 'Trip must be active ("rented") before marking as returned.');
  }

  booking.bookingStatus = status;
  if (status === 'returned' && booking.paymentStatus === 'pending') {
    booking.paymentStatus = 'paid';
  }
  booking.statusHistory.push({
    status,
    note: String(note).trim() || `Updated by driver ${req.user.fullName}`,
  });

  await booking.save();
  await syncCarAvailability(booking.car);

  await User.updateOne(
    { _id: req.user._id },
    { $set: { driverStatus: status === 'rented' ? 'on_trip' : 'available' } }
  );

  const updated = await Booking.findById(booking._id)
    .populate('car', 'name brand model year category images registrationNumber location')
    .populate('user', 'fullName email phone');

  res.status(200).json({
    success: true,
    message: status === 'rented' ? 'Trip started — vehicle marked as rented.' : 'Trip completed — vehicle marked as returned.',
    booking: updated,
  });
});

module.exports = {
  getDriverDashboard,
  updateDriverAvailability,
  updateDriverTripStatus,
};
