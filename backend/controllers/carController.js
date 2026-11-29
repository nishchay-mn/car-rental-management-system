const Car = require('../models/Car');
const Booking = require('../models/Booking');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { BLOCKING_BOOKING_STATUSES, validateRentalDates } = require('../services/bookingService');

function buildCarQuery(queryParams) {
  const {
    search,
    brand,
    category,
    transmission,
    fuelType,
    minPrice,
    maxPrice,
    minSeats,
    availabilityStatus,
    featured,
    location,
  } = queryParams;

  const filter = {};

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { model: regex }, { category: regex }, { location: regex }];
  }

  if (brand && brand !== 'All') filter.brand = new RegExp(`^${String(brand).trim()}$`, 'i');
  if (category && category !== 'All') filter.category = category;
  if (transmission && transmission !== 'All') filter.transmission = transmission;
  if (fuelType && fuelType !== 'All') filter.fuelType = fuelType;
  if (location && location !== 'All') {
    filter.location = new RegExp(String(location).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  if (availabilityStatus && availabilityStatus !== 'All') {
    filter.availabilityStatus = availabilityStatus;
  }
  if (featured === 'true') filter.isFeatured = true;

  if (minPrice || maxPrice) {
    filter.pricePerDay = {};
    if (minPrice !== undefined && minPrice !== '') filter.pricePerDay.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.pricePerDay.$lte = Number(maxPrice);
  }

  if (minSeats !== undefined && minSeats !== '') {
    filter.seatingCapacity = { $gte: Number(minSeats) };
  }

  return filter;
}

// GET /api/cars
const getCars = asyncHandler(async (req, res) => {
  const filter = buildCarQuery(req.query);

  // Optional date-window availability filtering
  if (req.query.pickupDateTime && req.query.returnDateTime) {
    const { pickupDateTime, returnDateTime } = validateRentalDates(
      req.query.pickupDateTime,
      req.query.returnDateTime,
      { allowPastForTest: true }
    );

    const conflictingBookings = await Booking.find({
      bookingStatus: { $in: BLOCKING_BOOKING_STATUSES },
      pickupDateTime: { $lt: returnDateTime },
      returnDateTime: { $gt: pickupDateTime },
    }).distinct('car');

    filter._id = { $nin: conflictingBookings };
    filter.availabilityStatus = { $ne: 'maintenance' };
  }

  let sortOption = { isFeatured: -1, createdAt: -1 };
  switch (req.query.sort) {
    case 'price_asc':
      sortOption = { pricePerDay: 1 };
      break;
    case 'price_desc':
      sortOption = { pricePerDay: -1 };
      break;
    case 'popular':
      sortOption = { totalBookings: -1, rating: -1 };
      break;
    case 'newest':
      sortOption = { year: -1, createdAt: -1 };
      break;
    default:
      break;
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 24));
  const skip = (page - 1) * limit;

  const [cars, total, brands] = await Promise.all([
    Car.find(filter).sort(sortOption).skip(skip).limit(limit),
    Car.countDocuments(filter),
    Car.distinct('brand'),
  ]);

  res.status(200).json({
    success: true,
    count: cars.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    brands: brands.sort(),
    cars,
  });
});

// GET /api/cars/available
const getAvailableCars = asyncHandler(async (req, res, next) => {
  req.query.availabilityStatus = 'available';
  return getCars(req, res, next);
});

// GET /api/cars/:id
const getCarById = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) {
    throw new ApiError(404, 'Car not found.');
  }

  // Return upcoming reserved date windows so the UI can inform customers
  const upcomingReservations = await Booking.find({
    car: car._id,
    bookingStatus: { $in: BLOCKING_BOOKING_STATUSES },
    returnDateTime: { $gte: new Date() },
  })
    .select('pickupDateTime returnDateTime bookingStatus')
    .sort({ pickupDateTime: 1 });

  res.status(200).json({
    success: true,
    car,
    upcomingReservations,
  });
});

// POST /api/cars (Admin)
const createCar = asyncHandler(async (req, res) => {
  const body = { ...req.body };

  if (typeof body.features === 'string') {
    body.features = body.features
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
  }

  let imageList = [];
  if (Array.isArray(body.images)) {
    imageList = body.images.filter(Boolean);
  } else if (typeof body.images === 'string' && body.images.trim()) {
    imageList = body.images
      .split(',')
      .map((img) => img.trim())
      .filter(Boolean);
  }

  if (req.files && req.files.length > 0) {
    const uploadedPaths = req.files.map((file) => `/uploads/${file.filename}`);
    imageList = [...uploadedPaths, ...imageList];
  }

  if (imageList.length === 0) {
    imageList = [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    ];
  }

  const car = await Car.create({
    name: body.name,
    brand: body.brand,
    model: body.model,
    year: Number(body.year),
    registrationNumber: body.registrationNumber,
    category: body.category,
    pricePerDay: Number(body.pricePerDay),
    fuelType: body.fuelType,
    transmission: body.transmission,
    seatingCapacity: Number(body.seatingCapacity),
    mileage: body.mileage || '16 km/l',
    location: body.location || 'Downtown Hub',
    description: body.description,
    features: body.features || [],
    images: imageList,
    availabilityStatus: body.availabilityStatus || 'available',
    isFeatured: body.isFeatured === true || body.isFeatured === 'true',
  });

  res.status(201).json({
    success: true,
    message: 'Vehicle added to fleet successfully.',
    car,
  });
});

// PUT /api/cars/:id (Admin)
const updateCar = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) {
    throw new ApiError(404, 'Car not found.');
  }

  const updates = { ...req.body };

  if (typeof updates.features === 'string') {
    updates.features = updates.features
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
  }

  let nextImages = car.images;
  if (Array.isArray(updates.images)) {
    nextImages = updates.images.filter(Boolean);
  } else if (typeof updates.images === 'string') {
    nextImages = updates.images
      .split(',')
      .map((img) => img.trim())
      .filter(Boolean);
  }

  if (req.files && req.files.length > 0) {
    const uploadedPaths = req.files.map((file) => `/uploads/${file.filename}`);
    nextImages = [...uploadedPaths, ...nextImages];
  }
  updates.images = nextImages;

  if (updates.year !== undefined) updates.year = Number(updates.year);
  if (updates.pricePerDay !== undefined) updates.pricePerDay = Number(updates.pricePerDay);
  if (updates.seatingCapacity !== undefined) updates.seatingCapacity = Number(updates.seatingCapacity);
  if (updates.isFeatured !== undefined) {
    updates.isFeatured = updates.isFeatured === true || updates.isFeatured === 'true';
  }

  const allowedFields = [
    'name',
    'brand',
    'model',
    'year',
    'registrationNumber',
    'category',
    'pricePerDay',
    'fuelType',
    'transmission',
    'seatingCapacity',
    'mileage',
    'location',
    'description',
    'features',
    'images',
    'availabilityStatus',
    'isFeatured',
  ];

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      car[field] = updates[field];
    }
  });

  await car.save();

  res.status(200).json({
    success: true,
    message: 'Vehicle updated successfully.',
    car,
  });
});

// DELETE /api/cars/:id (Admin)
const deleteCar = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) {
    throw new ApiError(404, 'Car not found.');
  }

  const activeBookingsCount = await Booking.countDocuments({
    car: car._id,
    bookingStatus: { $in: BLOCKING_BOOKING_STATUSES },
  });

  if (activeBookingsCount > 0) {
    throw new ApiError(
      400,
      'Cannot delete a vehicle with active or pending bookings. Cancel or complete them first.'
    );
  }

  await car.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Vehicle deleted successfully.',
  });
});

module.exports = {
  getCars,
  getAvailableCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
};
