const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    taxRate: {
      type: Number,
      default: 0.18,
      min: 0,
      max: 0.5,
    },
    serviceFee: {
      type: Number,
      default: 15,
      min: 0,
    },
    insuranceDailyRate: {
      type: Number,
      default: 18,
      min: 0,
    },
    driverDailyRate: {
      type: Number,
      default: 35,
      min: 0,
    },
    cancellationHoursBeforePickup: {
      type: Number,
      default: 12,
      min: 0,
    },
    companyName: {
      type: String,
      default: 'ApexDrive Rentals',
    },
    supportEmail: {
      type: String,
      default: 'support@apexdrive.com',
    },
    supportPhone: {
      type: String,
      default: '+1 (800) 555-0194',
    },
    officeAddress: {
      type: String,
      default: '450 Horizon Boulevard, Suite 300, Austin, TX 78701',
    },
    heroHeadline: {
      type: String,
      default: 'Drive the Extraordinary. Anywhere, Anytime.',
    },
    heroSubheadline: {
      type: String,
      default:
        'Curated fleet of luxury sedans, performance SUVs, and zero-emission EVs with transparent pricing and instant booking.',
    },
    pickupLocations: {
      type: [String],
      default: [
        'Downtown Hub',
        'International Airport Terminal 1',
        'Tech Park Central',
        'Westside Marina',
        'Central Railway Station',
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
