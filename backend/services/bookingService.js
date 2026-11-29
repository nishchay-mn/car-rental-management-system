const crypto = require('crypto');
const Car = require('../models/Car');
const Booking = require('../models/Booking');
const Setting = require('../models/Setting');
const { ApiError } = require('../middleware/errorHandler');

const BLOCKING_BOOKING_STATUSES = ['pending', 'approved', 'rented'];
const LOCK_TTL_MS = 10000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getGlobalSettings() {
  let settings = await Setting.findOne({ key: 'global' });
  if (!settings) {
    settings = await Setting.create({
      key: 'global',
      taxRate: Number(process.env.TAX_RATE) || 0.18,
      serviceFee: Number(process.env.SERVICE_FEE) || 15,
      insuranceDailyRate: Number(process.env.INSURANCE_DAILY_RATE) || 18,
    });
  }
  return settings;
}

/**
 * Parses and validates pickup and return timestamps.
 * Ensures returnDateTime > pickupDateTime and pickupDateTime is not in the past.
 */
function validateRentalDates(pickupInput, returnInput, { allowPastForTest = false } = {}) {
  const pickupDateTime = new Date(pickupInput);
  const returnDateTime = new Date(returnInput);

  if (Number.isNaN(pickupDateTime.getTime()) || Number.isNaN(returnDateTime.getTime())) {
    throw new ApiError(400, 'Valid pickup and return date/time values are required.');
  }

  const now = new Date();
  // Allow 10 minutes clock skew tolerance for immediate pickups
  if (!allowPastForTest && pickupDateTime.getTime() < now.getTime() - 10 * 60 * 1000) {
    throw new ApiError(400, 'Pickup date and time cannot be in the past.');
  }

  if (returnDateTime.getTime() <= pickupDateTime.getTime()) {
    throw new ApiError(400, 'Return date and time must be strictly after pickup date and time.');
  }

  const diffMs = returnDateTime.getTime() - pickupDateTime.getTime();
  const minRentalMs = 60 * 60 * 1000; // Minimum 1 hour
  if (diffMs < minRentalMs) {
    throw new ApiError(400, 'Minimum rental duration is 1 hour.');
  }

  const maxRentalDays = 90;
  const rentalDays = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  if (rentalDays > maxRentalDays) {
    throw new ApiError(400, `Maximum single online booking duration is ${maxRentalDays} days.`);
  }

  return { pickupDateTime, returnDateTime, rentalDays };
}

/**
 * Computes authoritative rental pricing on the server.
 * Frontend totals are never trusted.
 */
async function calculateServerPricing(
  dailyRate,
  rentalDays,
  includeInsurance = true,
  withDriver = false
) {
  const settings = await getGlobalSettings();
  const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

  const baseAmount = round2(dailyRate * rentalDays);
  const insuranceFee = includeInsurance ? round2(settings.insuranceDailyRate * rentalDays) : 0;
  const driverFee = withDriver ? round2((settings.driverDailyRate || 35) * rentalDays) : 0;
  const serviceFee = round2(settings.serviceFee);
  const taxableSubtotal = baseAmount + insuranceFee + driverFee + serviceFee;
  const taxRate = settings.taxRate;
  const taxAmount = round2(taxableSubtotal * taxRate);
  const totalAmount = round2(taxableSubtotal + taxAmount);

  return {
    priceBreakdown: {
      dailyRate: round2(dailyRate),
      baseAmount,
      insuranceFee,
      driverFee,
      serviceFee,
      taxRate,
      taxAmount,
    },
    totalAmount,
  };
}

/**
 * Checks whether a car has any overlapping active bookings for the requested window.
 */
async function hasOverlappingBooking(carId, pickupDateTime, returnDateTime, excludeBookingId = null) {
  const query = {
    car: carId,
    bookingStatus: { $in: BLOCKING_BOOKING_STATUSES },
    pickupDateTime: { $lt: returnDateTime },
    returnDateTime: { $gt: pickupDateTime },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const conflict = await Booking.findOne(query).select('_id bookingReference pickupDateTime returnDateTime');
  return conflict;
}

/**
 * Acquires an atomic per-car lock in MongoDB to prevent race conditions
 * when concurrent requests try to book the same vehicle simultaneously.
 */
async function acquireCarBookingLock(carId, maxAttempts = 12) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const now = new Date();
    const expiredBefore = new Date(now.getTime() - LOCK_TTL_MS);

    const lockedCar = await Car.findOneAndUpdate(
      {
        _id: carId,
        $or: [{ _bookingLock: null }, { _bookingLock: { $lt: expiredBefore } }],
      },
      { $set: { _bookingLock: now } },
      { new: true }
    );

    if (lockedCar) {
      return lockedCar;
    }

    // Verify the car even exists before retrying
    const exists = await Car.exists({ _id: carId });
    if (!exists) {
      throw new ApiError(404, 'Selected vehicle was not found.');
    }

    await sleep(40 + attempt * 20);
  }

  throw new ApiError(409, 'This vehicle is currently being booked by another request. Please try again.');
}

async function releaseCarBookingLock(carId) {
  await Car.updateOne({ _id: carId }, { $set: { _bookingLock: null } });
}

function generateBookingReference() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `APX-${datePart}-${randomPart}`;
}

/**
 * Creates a booking atomically with server-side validation, pricing, and overlap checks.
 */
async function createAtomicBooking({ user, payload }) {
  const {
    carId,
    pickupLocation,
    returnLocation,
    pickupDateTime: pickupInput,
    returnDateTime: returnInput,
    includeInsurance = true,
    withDriver = false,
    paymentMethod = 'card_mock',
    simulatePaymentFailure = false,
    notes = '',
  } = payload;

  if (!carId) {
    throw new ApiError(400, 'Car ID is required.');
  }
  if (!pickupLocation || !String(pickupLocation).trim()) {
    throw new ApiError(400, 'Pickup location is required.');
  }

  const { pickupDateTime, returnDateTime, rentalDays } = validateRentalDates(
    pickupInput,
    returnInput
  );

  const allowedPaymentMethods = ['card_mock', 'upi_mock', 'pay_at_pickup'];
  const sanitizedPaymentMethod = allowedPaymentMethods.includes(paymentMethod)
    ? paymentMethod
    : 'card_mock';

  const car = await acquireCarBookingLock(carId);
  try {
    if (car.availabilityStatus === 'maintenance') {
      throw new ApiError(400, 'This vehicle is currently under scheduled maintenance and unavailable.');
    }

    // Check overlapping dates against all active/pending/approved/rented bookings
    const conflict = await hasOverlappingBooking(car._id, pickupDateTime, returnDateTime);
    if (conflict) {
      throw new ApiError(
        409,
        `Vehicle is already reserved during the selected dates (Conflict ref: ${conflict.bookingReference}).`
      );
    }

    const { priceBreakdown, totalAmount } = await calculateServerPricing(
      car.pricePerDay,
      rentalDays,
      Boolean(includeInsurance),
      Boolean(withDriver)
    );

    let paymentStatus = 'pending';
    let bookingStatus = 'pending';
    let transactionRef = '';

    if (sanitizedPaymentMethod !== 'pay_at_pickup') {
      if (simulatePaymentFailure) {
        paymentStatus = 'failed';
        transactionRef = `MOCK-FAIL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      } else {
        paymentStatus = 'paid';
        transactionRef = `MOCK-TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      }
    }

    const bookingReference = generateBookingReference();

    const booking = await Booking.create({
      user: user._id,
      car: car._id,
      pickupLocation: String(pickupLocation).trim(),
      returnLocation: String(returnLocation || pickupLocation).trim(),
      pickupDateTime,
      returnDateTime,
      rentalDays,
      includeInsurance: Boolean(includeInsurance),
      withDriver: Boolean(withDriver),
      priceBreakdown,
      totalAmount,
      bookingStatus,
      paymentStatus,
      paymentMethod: sanitizedPaymentMethod,
      transactionRef,
      bookingReference,
      customerSnapshot: {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone || '',
        drivingLicense: user.drivingLicense || '',
      },
      notes: String(notes || '').trim(),
      statusHistory: [
        {
          status: bookingStatus,
          note: `Booking created (${sanitizedPaymentMethod}, payment ${paymentStatus})`,
        },
      ],
    });

    await Car.updateOne({ _id: car._id }, { $inc: { totalBookings: 1 } });

    return Booking.findById(booking._id)
      .populate('car', 'name brand model year category pricePerDay images location transmission fuelType registrationNumber')
      .populate('user', 'fullName email phone');
  } finally {
    await releaseCarBookingLock(carId);
  }
}

/**
 * Keeps Car.availabilityStatus synchronized with active 'rented' bookings.
 */
async function syncCarAvailability(carId) {
  const car = await Car.findById(carId);
  if (!car || car.availabilityStatus === 'maintenance') {
    return;
  }

  const activeRental = await Booking.exists({
    car: carId,
    bookingStatus: 'rented',
  });

  const nextStatus = activeRental ? 'rented' : 'available';
  if (car.availabilityStatus !== nextStatus) {
    car.availabilityStatus = nextStatus;
    await car.save();
  }
}

module.exports = {
  BLOCKING_BOOKING_STATUSES,
  getGlobalSettings,
  validateRentalDates,
  calculateServerPricing,
  hasOverlappingBooking,
  createAtomicBooking,
  syncCarAvailability,
};
