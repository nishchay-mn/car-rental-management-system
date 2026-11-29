require('dotenv').config();
const User = require('../models/User');
const Car = require('../models/Car');
const Booking = require('../models/Booking');
const ContactInquiry = require('../models/ContactInquiry');
const Setting = require('../models/Setting');
const { connectDB, disconnectDB } = require('../config/db');

const SAMPLE_CARS = [
  {
    name: 'Porsche 911 Carrera',
    brand: 'Porsche',
    model: '911 Carrera',
    year: 2025,
    registrationNumber: 'APX-911-GT',
    category: 'Sports',
    pricePerDay: 289,
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seatingCapacity: 4,
    mileage: '10.5 km/l',
    location: 'Downtown Hub',
    description:
      'Iconic twin-turbo flat-six grand tourer engineered for razor-sharp handling, effortless highway cruising, and unforgettable weekend escapes.',
    features: ['Adaptive Sport Seats', 'Bose Surround Sound', 'Apple CarPlay', 'Launch Control', '360° Parking Camera', 'Leather Interior'],
    images: [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: true,
    rating: 4.9,
    totalBookings: 24,
  },
  {
    name: 'Tesla Model S Plaid',
    brand: 'Tesla',
    model: 'Model S',
    year: 2025,
    registrationNumber: 'APX-EV-001',
    category: 'Electric',
    pricePerDay: 195,
    fuelType: 'Electric',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '637 km range',
    location: 'Tech Park Central',
    description:
      'Flagship all-electric executive fastback with tri-motor acceleration, 17-inch cinematic touchscreen, and complimentary Supercharger network access.',
    features: ['Autopilot Suite', 'Panoramic Glass Roof', 'Supercharging Included', 'Heated & Ventilated Seats', 'Wireless Charging', '17" Cinematic Display'],
    images: [
      'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1536700503339-1e4b06520771?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: true,
    rating: 4.9,
    totalBookings: 31,
  },
  {
    name: 'BMW X5 M Sport',
    brand: 'BMW',
    model: 'X5 xDrive40i',
    year: 2024,
    registrationNumber: 'APX-BMW-505',
    category: 'SUV',
    pricePerDay: 165,
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '14.2 km/l',
    location: 'International Airport Terminal 1',
    description:
      'Commanding luxury mid-size SUV combining mild-hybrid efficiency, adaptive air suspension, and spacious luggage capacity for family or business travel.',
    features: ['Adaptive Air Suspension', 'Panoramic Sunroof', 'Harman Kardon Audio', 'Head-Up Display', 'Blind Spot Assist', 'Power Tailgate'],
    images: [
      'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: true,
    rating: 4.8,
    totalBookings: 27,
  },
  {
    name: 'Mercedes-Benz S-Class',
    brand: 'Mercedes-Benz',
    model: 'S500 4MATIC',
    year: 2025,
    registrationNumber: 'APX-MB-700',
    category: 'Luxury',
    pricePerDay: 245,
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '13.5 km/l',
    location: 'Downtown Hub',
    description:
      'The benchmark of executive serenity. Features whisper-quiet cabin acoustics, massage rear seating, ambient lighting, and chauffeur-grade ride comfort.',
    features: ['Burmester 4D Sound', 'Executive Rear Seats', '64-Color Ambient Light', 'Air Balance Cabin', '360° Surround View', 'Adaptive Cruise'],
    images: [
      'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: true,
    rating: 5.0,
    totalBookings: 19,
  },
  {
    name: 'Range Rover Velar',
    brand: 'Land Rover',
    model: 'Velar Dynamic HSE',
    year: 2024,
    registrationNumber: 'APX-RR-404',
    category: 'SUV',
    pricePerDay: 185,
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '15.8 km/l',
    location: 'Westside Marina',
    description:
      'Avant-garde British design paired with all-terrain capability. Minimalist Pivi Pro dual-touchscreen cockpit and refined highway poise.',
    features: ['All-Wheel Drive', 'Meridian Sound System', 'Flush Door Handles', 'Terrain Response 2', 'Heated Steering Wheel', 'Keyless Entry'],
    images: [
      'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: false,
    rating: 4.7,
    totalBookings: 16,
  },
  {
    name: 'Audi A6 Prestige',
    brand: 'Audi',
    model: 'A6 45 TFSI',
    year: 2024,
    registrationNumber: 'APX-AUD-202',
    category: 'Sedan',
    pricePerDay: 125,
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '16.5 km/l',
    location: 'International Airport Terminal 1',
    description:
      'Sharp German executive sedan with Quattro traction, Virtual Cockpit Plus digital cluster, and poised comfort for daily corporate trips.',
    features: ['Audi Virtual Cockpit', 'Quattro AWD', 'Matrix LED Headlights', 'Tri-Zone Climate', 'Apple CarPlay & Android Auto', 'Parking Sensors'],
    images: [
      'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: true,
    rating: 4.8,
    totalBookings: 22,
  },
  {
    name: 'Toyota Camry Hybrid',
    brand: 'Toyota',
    model: 'Camry XSE Hybrid',
    year: 2024,
    registrationNumber: 'APX-TYT-108',
    category: 'Sedan',
    pricePerDay: 78,
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    seatingCapacity: 5,
    mileage: '23.4 km/l',
    location: 'Central Railway Station',
    description:
      'Dependable, ultra-fuel-efficient midsize sedan delivering smooth hybrid acceleration, generous rear legroom, and Toyota Safety Sense 3.0.',
    features: ['Toyota Safety Sense', 'Adaptive Cruise Control', 'Lane Keep Assist', 'Dual-Zone Climate', 'Bluetooth & CarPlay', 'Rearview Camera'],
    images: [
      'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: false,
    rating: 4.7,
    totalBookings: 42,
  },
  {
    name: 'Ford Mustang GT',
    brand: 'Ford',
    model: 'Mustang GT Fastback',
    year: 2024,
    registrationNumber: 'APX-MST-500',
    category: 'Sports',
    pricePerDay: 155,
    fuelType: 'Petrol',
    transmission: 'Manual',
    seatingCapacity: 4,
    mileage: '9.8 km/l',
    location: 'Westside Marina',
    description:
      'Pure American V8 muscle with a 6-speed manual gearbox, active valve performance exhaust, and bold fastback silhouette for coastal drives.',
    features: ['5.0L V8 Engine', '6-Speed Manual', 'Active Exhaust', 'Track Apps Telemetry', 'Recaro Seats', 'Brembo Brakes'],
    images: [
      'https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: false,
    rating: 4.8,
    totalBookings: 18,
  },
  {
    name: 'Volkswagen Golf GTI',
    brand: 'Volkswagen',
    model: 'Golf GTI',
    year: 2024,
    registrationNumber: 'APX-VW-303',
    category: 'Hatchback',
    pricePerDay: 68,
    fuelType: 'Petrol',
    transmission: 'Manual',
    seatingCapacity: 5,
    mileage: '17.2 km/l',
    location: 'Central Railway Station',
    description:
      'Agile European hot hatch perfect for tight city streets and spirited weekend bends, balancing everyday practicality with turbocharged punch.',
    features: ['Digital Cockpit Pro', 'Sport Suspension', 'Plaid Sport Seats', 'LED Ambient Cabin', 'Android Auto & CarPlay', 'Front Assist'],
    images: [
      'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: false,
    rating: 4.6,
    totalBookings: 29,
  },
  {
    name: 'Kia Carnival Limousine',
    brand: 'Kia',
    model: 'Carnival SX Prestige',
    year: 2024,
    registrationNumber: 'APX-KIA-808',
    category: 'MUV',
    pricePerDay: 118,
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seatingCapacity: 7,
    mileage: '14.8 km/l',
    location: 'International Airport Terminal 1',
    description:
      'Spacious 7-seater luxury family cruiser with VIP lounge captain chairs, dual sliding power doors, and expansive luggage room for group road trips.',
    features: ['7-Passenger Seating', 'VIP Lounge Chairs', 'Dual Power Doors', 'Rear Entertainment', 'Tri-Zone Climate', '360° Camera'],
    images: [
      'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=80',
    ],
    availabilityStatus: 'available',
    isFeatured: false,
    rating: 4.7,
    totalBookings: 15,
  },
];

async function seedDatabase({ onlyIfEmpty = true } = {}) {
  const existingCars = await Car.countDocuments();
  const existingUsers = await User.countDocuments();

  if (onlyIfEmpty && existingCars > 0 && existingUsers > 0) {
    return;
  }

  await Setting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        taxRate: Number(process.env.TAX_RATE) || 0.18,
        serviceFee: Number(process.env.SERVICE_FEE) || 15,
        insuranceDailyRate: Number(process.env.INSURANCE_DAILY_RATE) || 18,
        cancellationHoursBeforePickup: 12,
      },
    },
    { upsert: true, new: true }
  );

  let admin = await User.findOne({ email: (process.env.ADMIN_EMAIL || 'admin@apexdrive.com').toLowerCase() });
  if (!admin) {
    const adminPasswordHash = await User.hashPassword(process.env.ADMIN_PASSWORD || 'Admin@12345');
    admin = await User.create({
      fullName: 'Marcus Vance (Admin)',
      email: (process.env.ADMIN_EMAIL || 'admin@apexdrive.com').toLowerCase(),
      passwordHash: adminPasswordHash,
      phone: '+1 555-010-9900',
      role: 'admin',
      status: 'active',
    });
  }

  let customer = await User.findOne({ email: 'alex.morgan@example.com' });
  if (!customer) {
    const custHash = await User.hashPassword('Customer@123');
    customer = await User.create({
      fullName: 'Alex Morgan',
      email: 'alex.morgan@example.com',
      passwordHash: custHash,
      phone: '+1 555-234-5678',
      drivingLicense: 'DL-TX-9948210',
      address: '210 Congress Ave, Austin, TX',
      role: 'customer',
      status: 'active',
    });
  }

  let customer2 = await User.findOne({ email: 'priya.sharma@example.com' });
  if (!customer2) {
    const custHash2 = await User.hashPassword('Customer@123');
    customer2 = await User.create({
      fullName: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      passwordHash: custHash2,
      phone: '+1 555-876-5432',
      drivingLicense: 'DL-CA-7712304',
      address: '88 Market St, San Francisco, CA',
      role: 'customer',
      status: 'active',
    });
  }

  let driver1 = await User.findOne({ email: 'driver@apexdrive.com' });
  if (!driver1) {
    const driverHash = await User.hashPassword('Driver@123');
    driver1 = await User.create({
      fullName: 'Rohan Kapoor (Driver)',
      email: 'driver@apexdrive.com',
      passwordHash: driverHash,
      phone: '+1 555-640-7711',
      drivingLicense: 'CDL-TX-882190',
      address: 'Austin Fleet Hub, TX',
      role: 'driver',
      driverStatus: 'available',
      driverExperienceYears: 6,
      status: 'active',
    });
  }

  let driver2 = await User.findOne({ email: 'sarah.driver@apexdrive.com' });
  if (!driver2) {
    const driverHash2 = await User.hashPassword('Driver@123');
    driver2 = await User.create({
      fullName: 'Sarah Jenkins (Driver)',
      email: 'sarah.driver@apexdrive.com',
      passwordHash: driverHash2,
      phone: '+1 555-640-7722',
      drivingLicense: 'CDL-TX-551042',
      address: 'Airport Terminal Hub, Austin, TX',
      role: 'driver',
      driverStatus: 'available',
      driverExperienceYears: 4,
      status: 'active',
    });
  }

  let cars = await Car.find();
  if (cars.length === 0) {
    cars = await Car.insertMany(SAMPLE_CARS);
  }

  const bookingCount = await Booking.countDocuments();
  if (bookingCount === 0 && cars.length >= 4) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await Booking.insertMany([
      {
        user: customer._id,
        car: cars[1]._id,
        pickupLocation: 'Tech Park Central',
        returnLocation: 'Tech Park Central',
        pickupDateTime: new Date(now - 18 * day),
        returnDateTime: new Date(now - 15 * day),
        rentalDays: 3,
        includeInsurance: true,
        withDriver: true,
        assignedDriver: driver1._id,
        priceBreakdown: {
          dailyRate: cars[1].pricePerDay,
          baseAmount: cars[1].pricePerDay * 3,
          insuranceFee: 54,
          driverFee: 105,
          serviceFee: 15,
          taxRate: 0.18,
          taxAmount: 136.62,
        },
        totalAmount: 895.62,
        bookingStatus: 'returned',
        paymentStatus: 'paid',
        paymentMethod: 'card_mock',
        transactionRef: 'MOCK-TXN-SEED01',
        bookingReference: 'APX-20261110-S001',
        customerSnapshot: {
          fullName: customer.fullName,
          email: customer.email,
          phone: customer.phone,
          drivingLicense: customer.drivingLicense,
        },
        statusHistory: [
          { status: 'pending', note: 'Booking created' },
          { status: 'approved', note: 'Approved by admin' },
          { status: 'rented', note: 'Vehicle picked up' },
          { status: 'returned', note: 'Vehicle returned in good condition' },
        ],
        createdAt: new Date(now - 19 * day),
      },
      {
        user: customer2._id,
        car: cars[2]._id,
        pickupLocation: 'International Airport Terminal 1',
        returnLocation: 'International Airport Terminal 1',
        pickupDateTime: new Date(now - 6 * day),
        returnDateTime: new Date(now - 2 * day),
        rentalDays: 4,
        includeInsurance: true,
        priceBreakdown: {
          dailyRate: cars[2].pricePerDay,
          baseAmount: cars[2].pricePerDay * 4,
          insuranceFee: 72,
          serviceFee: 15,
          taxRate: 0.18,
          taxAmount: 134.46,
        },
        totalAmount: 881.46,
        bookingStatus: 'returned',
        paymentStatus: 'paid',
        paymentMethod: 'upi_mock',
        transactionRef: 'MOCK-TXN-SEED02',
        bookingReference: 'APX-20261120-S002',
        customerSnapshot: {
          fullName: customer2.fullName,
          email: customer2.email,
          phone: customer2.phone,
          drivingLicense: customer2.drivingLicense,
        },
        statusHistory: [{ status: 'returned', note: 'Completed trip' }],
        createdAt: new Date(now - 7 * day),
      },
      {
        user: customer._id,
        car: cars[0]._id,
        pickupLocation: 'Downtown Hub',
        returnLocation: 'Downtown Hub',
        pickupDateTime: new Date(now + 4 * day),
        returnDateTime: new Date(now + 6 * day),
        rentalDays: 2,
        includeInsurance: true,
        withDriver: true,
        assignedDriver: driver1._id,
        priceBreakdown: {
          dailyRate: cars[0].pricePerDay,
          baseAmount: cars[0].pricePerDay * 2,
          insuranceFee: 36,
          driverFee: 70,
          serviceFee: 15,
          taxRate: 0.18,
          taxAmount: 125.82,
        },
        totalAmount: 824.82,
        bookingStatus: 'approved',
        paymentStatus: 'paid',
        paymentMethod: 'card_mock',
        transactionRef: 'MOCK-TXN-SEED03',
        bookingReference: 'APX-20261128-S003',
        customerSnapshot: {
          fullName: customer.fullName,
          email: customer.email,
          phone: customer.phone,
          drivingLicense: customer.drivingLicense,
        },
        statusHistory: [
          { status: 'pending', note: 'Booking created' },
          { status: 'approved', note: 'Approved for upcoming pickup' },
        ],
      },
      {
        user: customer2._id,
        car: cars[3]._id,
        pickupLocation: 'Downtown Hub',
        returnLocation: 'Downtown Hub',
        pickupDateTime: new Date(now + 8 * day),
        returnDateTime: new Date(now + 11 * day),
        rentalDays: 3,
        includeInsurance: false,
        priceBreakdown: {
          dailyRate: cars[3].pricePerDay,
          baseAmount: cars[3].pricePerDay * 3,
          insuranceFee: 0,
          serviceFee: 15,
          taxRate: 0.18,
          taxAmount: 135.0,
        },
        totalAmount: 885.0,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        paymentMethod: 'pay_at_pickup',
        transactionRef: '',
        bookingReference: 'APX-20261128-S004',
        customerSnapshot: {
          fullName: customer2.fullName,
          email: customer2.email,
          phone: customer2.phone,
          drivingLicense: customer2.drivingLicense,
        },
        statusHistory: [{ status: 'pending', note: 'Awaiting admin review' }],
      },
    ]);
  }

  const inquiryCount = await ContactInquiry.countDocuments();
  if (inquiryCount === 0) {
    await ContactInquiry.insertMany([
      {
        name: 'Daniel Brooks',
        email: 'daniel.brooks@example.com',
        phone: '+1 555-390-1122',
        subject: 'Corporate Monthly Fleet Inquiry',
        message: 'Looking for 4 executive sedans for our visiting engineering team next month. Do you offer corporate rates?',
        inquiryStatus: 'new',
      },
      {
        name: 'Elena Rostova',
        email: 'elena.r@example.com',
        phone: '+1 555-441-8890',
        subject: 'Airport Terminal 1 After-Hours Pickup',
        message: 'My flight lands at 11:30 PM. Is contactless key locker pickup available at Terminal 1?',
        inquiryStatus: 'resolved',
        adminNote: 'Confirmed 24/7 digital key locker availability at Terminal 1.',
      },
    ]);
  }

  console.log('Database seeded with ApexDrive fleet, demo accounts, bookings, and settings.');
}

if (require.main === module) {
  (async () => {
    await connectDB();
    await seedDatabase({ onlyIfEmpty: false });
    await disconnectDB();
    process.exit(0);
  })().catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase, SAMPLE_CARS };
