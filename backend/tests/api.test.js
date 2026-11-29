process.env.NODE_ENV = 'test';
process.env.USE_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_apexdrive_2026';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../utils/seed');
const Car = require('../models/Car');

describe('ApexDrive Car Rental API Integration Tests', () => {
  let adminToken = '';
  let customerToken = '';
  let secondCustomerToken = '';
  let targetCarId = '';
  let createdBookingId = '';

  before(async () => {
    await connectDB();
    await seedDatabase({ onlyIfEmpty: false });
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('registers a new customer and ignores role escalation attempts', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test Driver',
      email: 'testdriver@example.com',
      password: 'Password123!',
      phone: '+1 555-000-1111',
      role: 'admin', // Attempted escalation
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.role, 'customer');
    assert.ok(res.body.token);
    customerToken = res.body.token;
  });

  it('registers a second customer for concurrency tests and allows driver self-registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Second Driver',
      email: 'seconddriver@example.com',
      password: 'Password123!',
    });

    assert.equal(res.status, 201);
    secondCustomerToken = res.body.token;

    const drvRes = await request(app).post('/api/auth/register').send({
      fullName: 'New Chauffeur',
      email: 'newchauffeur@example.com',
      password: 'Password123!',
      role: 'driver',
      drivingLicense: 'CDL-9988',
      driverExperienceYears: 5,
    });
    assert.equal(drvRes.status, 201);
    assert.equal(drvRes.body.user.role, 'driver');
  });

  it('logs in seeded admin and rejects invalid password', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: 'admin@apexdrive.com',
      password: 'WrongPassword',
    });
    assert.equal(badRes.status, 401);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'admin@apexdrive.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@12345',
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.user.role, 'admin');
    adminToken = okRes.body.token;
  });

  it('enforces role-based access control on admin endpoints', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    assert.equal(unauth.status, 401);

    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.ok(allowed.body.stats.totalCars >= 10);
  });

  it('lists, searches, and filters cars', async () => {
    const allRes = await request(app).get('/api/cars');
    assert.equal(allRes.status, 200);
    assert.ok(allRes.body.cars.length >= 10);

    const elecRes = await request(app).get('/api/cars?category=Electric&transmission=Automatic');
    assert.equal(elecRes.status, 200);
    assert.ok(elecRes.body.cars.every((c) => c.category === 'Electric'));
  });

  it('allows admin to create and edit a car while blocking customers', async () => {
    const custCreate = await request(app)
      .post('/api/cars')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Unauthorized Car' });
    assert.equal(custCreate.status, 403);

    const adminCreate = await request(app)
      .post('/api/cars')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Lucid Air Touring',
        brand: 'Lucid',
        model: 'Air Touring',
        year: 2025,
        registrationNumber: 'APX-LUC-777',
        category: 'Electric',
        pricePerDay: 210,
        fuelType: 'Electric',
        transmission: 'Automatic',
        seatingCapacity: 5,
        description: 'Long-range luxury electric sedan for integration testing.',
        features: 'Glass Canopy, DreamDrive',
        isFeatured: true,
      });

    assert.equal(adminCreate.status, 201);
    targetCarId = adminCreate.body.car._id;

    const editRes = await request(app)
      .put(`/api/cars/${targetCarId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pricePerDay: 200 });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.car.pricePerDay, 200);
  });

  it('rejects invalid rental dates (return before pickup & past pickup)', async () => {
    const future1 = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const future2 = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    const invalidOrder = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Downtown Hub',
        pickupDateTime: future1,
        returnDateTime: future2,
      });
    assert.equal(invalidOrder.status, 400);

    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const pastOrder = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Downtown Hub',
        pickupDateTime: pastDate,
        returnDateTime: future1,
      });
    assert.equal(pastOrder.status, 400);
  });

  it('creates booking with server-calculated pricing (ignoring client totalAmount)', async () => {
    const pickup = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const ret = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(); // 2 days @ $200 = $400 + $36 ins + $15 fee = $451 + 18% tax ($81.18) = $532.18

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Downtown Hub',
        pickupDateTime: pickup,
        returnDateTime: ret,
        includeInsurance: true,
        paymentMethod: 'card_mock',
        totalAmount: 1, // Attempted price tampering
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.booking.rentalDays, 2);
    assert.equal(res.body.booking.totalAmount, 532.18);
    assert.equal(res.body.booking.paymentStatus, 'paid');
    createdBookingId = res.body.booking._id;
  });

  it('prevents overlapping bookings and handles concurrent race requests safely', async () => {
    const overlapPickup = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const overlapReturn = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    const overlapRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Downtown Hub',
        pickupDateTime: overlapPickup,
        returnDateTime: overlapReturn,
      });
    assert.equal(overlapRes.status, 409);

    // Concurrent requests for non-overlapping window [day +10, day +12]
    const concPickup = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const concReturn = new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString();

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          carId: targetCarId,
          pickupLocation: 'Downtown Hub',
          pickupDateTime: concPickup,
          returnDateTime: concReturn,
        }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .send({
          carId: targetCarId,
          pickupLocation: 'Downtown Hub',
          pickupDateTime: concPickup,
          returnDateTime: concReturn,
        }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  it('processes admin booking lifecycle and syncs car availability status', async () => {
    const approveRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.booking.bookingStatus, 'approved');

    const rentRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'rented' });
    assert.equal(rentRes.status, 200);
    assert.equal(rentRes.body.booking.bookingStatus, 'rented');

    let carDoc = await Car.findById(targetCarId);
    assert.equal(carDoc.availabilityStatus, 'rented');

    const returnRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/return`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    assert.equal(returnRes.status, 200);
    assert.equal(returnRes.body.booking.bookingStatus, 'returned');

    carDoc = await Car.findById(targetCarId);
    assert.equal(carDoc.availabilityStatus, 'available');
  });

  it('allows customer to cancel an upcoming booking and refunds mock payment', async () => {
    const pickup = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
    const ret = new Date(Date.now() + 22 * 24 * 60 * 60 * 1000).toISOString();

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Tech Park Central',
        pickupDateTime: pickup,
        returnDateTime: ret,
        paymentMethod: 'card_mock',
      });
    assert.equal(bookRes.status, 201);

    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookRes.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Trip rescheduled' });

    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.booking.bookingStatus, 'cancelled');
    assert.equal(cancelRes.body.booking.paymentStatus, 'refunded');
  });

  it('submits contact inquiry and allows admin resolution', async () => {
    const submitRes = await request(app).post('/api/contact').send({
      name: 'Maya Lin',
      email: 'maya@example.com',
      subject: 'Long term lease',
      message: 'Do you offer 30-day EV packages?',
    });
    assert.equal(submitRes.status, 201);

    const updateRes = await request(app)
      .patch(`/api/contact/${submitRes.body.inquiry._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ inquiryStatus: 'resolved', adminNote: 'Sent corporate rate card.' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.inquiry.inquiryStatus, 'resolved');
  });

  it('supports driver assignment and full driver trip lifecycle', async () => {
    const driverLogin = await request(app).post('/api/auth/login').send({
      email: 'driver@apexdrive.com',
      password: 'Driver@123',
    });
    assert.equal(driverLogin.status, 200);
    assert.equal(driverLogin.body.user.role, 'driver');
    const driverToken = driverLogin.body.token;

    // Customer cannot access driver dashboard
    const custDriverRes = await request(app)
      .get('/api/driver/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(custDriverRes.status, 403);

    // Customer creates a booking requesting a driver (2 days @ $200 + $36 ins + $70 driver + $15 fee = $521 + 18% = $614.78)
    const pickup = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString();
    const ret = new Date(Date.now() + 27 * 24 * 60 * 60 * 1000).toISOString();
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        carId: targetCarId,
        pickupLocation: 'Downtown Hub',
        pickupDateTime: pickup,
        returnDateTime: ret,
        includeInsurance: true,
        withDriver: true,
        paymentMethod: 'card_mock',
      });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.body.booking.withDriver, true);
    assert.equal(bookRes.body.booking.totalAmount, 614.78);

    const tripId = bookRes.body.booking._id;

    // Admin approves and assigns seeded driver
    await request(app)
      .patch(`/api/bookings/${tripId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    const assignRes = await request(app)
      .patch(`/api/bookings/${tripId}/assign-driver`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId: driverLogin.body.user.id });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.booking.assignedDriver._id, driverLogin.body.user.id);

    // Driver starts trip and then completes return
    const startRes = await request(app)
      .patch(`/api/driver/trips/${tripId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'rented' });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.body.booking.bookingStatus, 'rented');

    const completeRes = await request(app)
      .patch(`/api/driver/trips/${tripId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'returned' });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.booking.bookingStatus, 'returned');

    const driverDash = await request(app)
      .get('/api/driver/dashboard')
      .set('Authorization', `Bearer ${driverToken}`);
    assert.equal(driverDash.status, 200);
    assert.ok(driverDash.body.stats.completedCount >= 1);
  });
});
