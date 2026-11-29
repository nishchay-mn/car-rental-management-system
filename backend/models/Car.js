const mongoose = require('mongoose');

const carSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Car name is required'],
      trim: true,
      maxlength: [100, 'Car name cannot exceed 100 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      index: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Manufacturing year is required'],
      min: [1995, 'Year must be 1995 or later'],
      max: [2030, 'Year cannot be later than 2030'],
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Sedan', 'SUV', 'Luxury', 'Sports', 'Electric', 'Hatchback', 'MUV'],
      index: true,
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Price per day is required'],
      min: [1, 'Price per day must be positive'],
      index: true,
    },
    fuelType: {
      type: String,
      required: [true, 'Fuel type is required'],
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'],
      index: true,
    },
    transmission: {
      type: String,
      required: [true, 'Transmission is required'],
      enum: ['Automatic', 'Manual'],
      index: true,
    },
    seatingCapacity: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: [2, 'Seating capacity must be at least 2'],
      max: [12, 'Seating capacity cannot exceed 12'],
    },
    mileage: {
      type: String,
      trim: true,
      default: '16 km/l',
    },
    location: {
      type: String,
      trim: true,
      default: 'Downtown Hub',
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    features: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'rented', 'maintenance'],
      default: 'available',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 1,
      max: 5,
    },
    totalBookings: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Internal lock timestamp used for concurrency-safe booking creation
    _bookingLock: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

carSchema.index({ name: 'text', brand: 'text', model: 'text', description: 'text', location: 'text' });

module.exports = mongoose.model('Car', carSchema);
