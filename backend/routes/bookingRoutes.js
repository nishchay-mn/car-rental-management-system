const express = require('express');
const {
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
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/quote', quoteBooking);

router.use(protect);

router.post('/', createBooking);
router.get('/my', getMyBookings);
router.get('/', authorize('admin'), getAllBookings);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id/pay', mockPayBooking);

router.patch('/:id/status', authorize('admin'), updateBookingStatus);
router.patch('/:id/approve', authorize('admin'), approveBooking);
router.patch('/:id/reject', authorize('admin'), rejectBooking);
router.patch('/:id/return', authorize('admin'), returnCarBooking);
router.patch('/:id/assign-driver', authorize('admin'), assignDriver);

module.exports = router;
