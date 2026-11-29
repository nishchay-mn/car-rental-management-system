const mongoose = require('mongoose');

const priceBreakdownSchema = new mongoose.Schema(
  {
    dailyRate: { type: Number, required: true },
    baseAmount: { type: Number, required: true },
    insuranceFee: { type: Number, default: 0 },
    driverFee: { type: Number, default: 0 },
    serviceFee: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0.18 },
    taxAmount: { type: Number, required: true },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    car: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      required: true,
      index: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    returnLocation: {
      type: String,
      trim: true,
      default: '',
    },
    pickupDateTime: {
      type: Date,
      required: [true, 'Pickup date and time is required'],
      index: true,
    },
    returnDateTime: {
      type: Date,
      required: [true, 'Return date and time is required'],
      index: true,
    },
    rentalDays: {
      type: Number,
      required: true,
      min: [1, 'Rental duration must be at least 1 day'],
    },
    includeInsurance: {
      type: Boolean,
      default: true,
    },
    withDriver: {
      type: Boolean,
      default: false,
    },
    assignedDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    priceBreakdown: {
      type: priceBreakdownSchema,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'approved', 'rented', 'returned', 'rejected', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['card_mock', 'upi_mock', 'pay_at_pickup'],
      default: 'card_mock',
    },
    transactionRef: {
      type: String,
      default: '',
    },
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    customerSnapshot: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
      drivingLicense: { type: String, default: '' },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ car: 1, bookingStatus: 1, pickupDateTime: 1, returnDateTime: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
