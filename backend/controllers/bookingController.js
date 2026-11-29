const Booking = require('../models/Booking');
const Car = require('../models/Car');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const {
  validateRentalDates,
  calculateServerPricing,
  hasOverlappingBooking,
  createAtomicBooking,
  syncCarAvailability,
  getGlobalSettings,
} = require('../services/bookingService');

// POST /api/bookings/quote (Preview authoritative pricing & availability)
const quoteBooking = asyncHandler(async (req, res) => {
  const {
    carId,
    pickupDateTime: pickupInput,
    returnDateTime: returnInput,
    includeInsurance = true,
    withDriver = false,
  } = req.body;

  const car = await Car.findById(carId);
  if (!car) {
    throw new ApiError(404, 'Car not found.');
  }

  const { pickupDateTime, returnDateTime, rentalDays } = validateRentalDates(
    pickupInput,
    returnInput
  );

  const conflict = await hasOverlappingBooking(car._id, pickupDateTime, returnDateTime);
  const { priceBreakdown, totalAmount } = await calculateServerPricing(
    car.pricePerDay,
    rentalDays,
    Boolean(includeInsurance),
    Boolean(withDriver)
  );

  res.status(200).json({
    success: true,
    available: !conflict && car.availabilityStatus !== 'maintenance',
    conflictMessage: conflict
      ? `Selected dates overlap with an existing reservation (${conflict.bookingReference}).`
      : car.availabilityStatus === 'maintenance'
        ? 'Vehicle is currently under maintenance.'
        : null,
    rentalDays,
    priceBreakdown,
    totalAmount,
  });
});

// POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const booking = await createAtomicBooking({
    user: req.user,
    payload: req.body,
  });

  res.status(201).json({
    success: true,
    message:
      booking.paymentStatus === 'failed'
        ? 'Booking created with failed mock payment. Retry payment or contact support.'
        : 'Booking confirmed and awaiting dispatch approval.',
    booking,
  });
});

// GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('car', 'name brand model year category pricePerDay images location transmission fuelType registrationNumber')
    .populate('assignedDriver', 'fullName phone driverStatus')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: bookings.length,
    bookings,
  });
});

// GET /api/bookings (Admin)
const getAllBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.bookingStatus = req.query.status;
  }
  if (req.query.paymentStatus && req.query.paymentStatus !== 'All') {
    filter.paymentStatus = req.query.paymentStatus;
  }

  const bookings = await Booking.find(filter)
    .populate('car', 'name brand model year category pricePerDay images registrationNumber')
    .populate('user', 'fullName email phone status')
    .populate('assignedDriver', 'fullName email phone driverStatus')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: bookings.length,
    bookings,
  });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('car')
    .populate('user', 'fullName email phone drivingLicense address');

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isOwner = booking.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to view this booking.');
  }

  res.status(200).json({
    success: true,
    booking,
  });
});

// PATCH /api/bookings/:id/cancel (Customer or Admin)
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isOwner = booking.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to cancel this booking.');
  }

  if (['cancelled', 'rejected', 'returned'].includes(booking.bookingStatus)) {
    throw new ApiError(400, `Cannot cancel a booking with status "${booking.bookingStatus}".`);
  }

  if (!isAdmin && booking.bookingStatus === 'rented') {
    throw new ApiError(400, 'Active rentals cannot be self-cancelled. Please contact support.');
  }

  if (!isAdmin) {
    const settings = await getGlobalSettings();
    const hoursUntilPickup =
      (new Date(booking.pickupDateTime).getTime() - Date.now()) / (60 * 60 * 1000);
    if (hoursUntilPickup < settings.cancellationHoursBeforePickup) {
      throw new ApiError(
        400,
        `Self-cancellation is permitted at least ${settings.cancellationHoursBeforePickup} hours before pickup.`
      );
    }
  }

  booking.bookingStatus = 'cancelled';
  booking.cancellationReason =
    String(req.body.reason || '').trim() || (isAdmin ? 'Cancelled by administrator' : 'Cancelled by customer');
  if (booking.paymentStatus === 'paid') {
    booking.paymentStatus = 'refunded';
  }
  booking.statusHistory.push({
    status: 'cancelled',
    note: booking.cancellationReason,
  });

  await booking.save();
  await syncCarAvailability(booking.car);

  const updated = await Booking.findById(booking._id)
    .populate('car', 'name brand model year category pricePerDay images location')
    .populate('user', 'fullName email phone');

  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully.',
    booking: updated,
  });
});

// PATCH /api/bookings/:id/pay (Mock payment retry/completion)
const mockPayBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized.');
  }

  if (['cancelled', 'rejected'].includes(booking.bookingStatus)) {
    throw new ApiError(400, 'Cannot pay for a cancelled or rejected booking.');
  }

  booking.paymentStatus = 'paid';
  booking.paymentMethod = req.body.paymentMethod || booking.paymentMethod || 'card_mock';
  booking.transactionRef = `MOCK-TXN-${Date.now().toString(36).toUpperCase()}`;
  booking.statusHistory.push({
    status: booking.bookingStatus,
    note: `Mock payment completed (${booking.transactionRef})`,
  });

  await booking.save();

  res.status(200).json({
    success: true,
    message: 'Mock payment recorded successfully.',
    booking,
  });
});

// PATCH /api/bookings/:id/status (Admin transition handler)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  const allowedStatuses = ['approved', 'rejected', 'rented', 'returned', 'cancelled'];

  if (!allowedStatuses.includes(status)) {
    throw new ApiError(400, `Invalid status. Allowed: ${allowedStatuses.join(', ')}`);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const validTransitions = {
    pending: ['approved', 'rejected', 'cancelled', 'rented'],
    approved: ['rented', 'cancelled', 'rejected'],
    rented: ['returned'],
    returned: [],
    rejected: [],
    cancelled: [],
  };

  const allowedNext = validTransitions[booking.bookingStatus] || [];
  if (!allowedNext.includes(status)) {
    throw new ApiError(
      400,
      `Cannot transition booking from "${booking.bookingStatus}" to "${status}".`
    );
  }

  booking.bookingStatus = status;
  if ((status === 'rejected' || status === 'cancelled') && booking.paymentStatus === 'paid') {
    booking.paymentStatus = 'refunded';
  }
  if (status === 'returned' && booking.paymentStatus === 'pending') {
    booking.paymentStatus = 'paid';
  }

  booking.statusHistory.push({
    status,
    note: String(note).trim() || `Status updated to ${status} by admin`,
  });

  await booking.save();
  await syncCarAvailability(booking.car);

  const updated = await Booking.findById(booking._id)
    .populate('car', 'name brand model year category pricePerDay images registrationNumber availabilityStatus')
    .populate('user', 'fullName email phone');

  res.status(200).json({
    success: true,
    message: `Booking marked as ${status}.`,
    booking: updated,
  });
});

const approveBooking = (req, res, next) => {
  req.body.status = 'approved';
  return updateBookingStatus(req, res, next);
};

const rejectBooking = (req, res, next) => {
  req.body.status = 'rejected';
  return updateBookingStatus(req, res, next);
};

const returnCarBooking = (req, res, next) => {
  req.body.status = 'returned';
  return updateBookingStatus(req, res, next);
};

// PATCH /api/bookings/:id/assign-driver (Admin)
const assignDriver = asyncHandler(async (req, res) => {
  const { driverId } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (!driverId) {
    booking.assignedDriver = null;
    booking.statusHistory.push({
      status: booking.bookingStatus,
      note: 'Assigned driver removed by admin',
    });
  } else {
    const driver = await User.findOne({ _id: driverId, role: 'driver' });
    if (!driver) {
      throw new ApiError(404, 'Selected driver account was not found.');
    }
    if (driver.status === 'blocked') {
      throw new ApiError(400, 'Cannot assign a blocked driver.');
    }
    booking.assignedDriver = driver._id;
    booking.statusHistory.push({
      status: booking.bookingStatus,
      note: `Driver ${driver.fullName} assigned`,
    });
  }

  await booking.save();

  const updated = await Booking.findById(booking._id)
    .populate('car', 'name brand model year category pricePerDay images registrationNumber availabilityStatus')
    .populate('user', 'fullName email phone')
    .populate('assignedDriver', 'fullName email phone driverStatus');

  res.status(200).json({
    success: true,
    message: driverId ? 'Driver assigned to booking successfully.' : 'Driver unassigned.',
    booking: updated,
  });
});

module.exports = {
  quoteBooking,
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  cancelBooking,
  mockPayBooking,
  updateBookingStatus,
  approveBooking,
  rejectBooking,
  returnCarBooking,
  assignDriver,
};
