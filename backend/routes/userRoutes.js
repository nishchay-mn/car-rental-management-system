const express = require('express');
const {
  createDriver,
  getAllUsers,
  getUserBookingHistory,
  updateUserStatus,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getAllUsers);
router.post('/drivers', createDriver);
router.get('/:id/bookings', getUserBookingHistory);
router.patch('/:id/status', updateUserStatus);

module.exports = router;
