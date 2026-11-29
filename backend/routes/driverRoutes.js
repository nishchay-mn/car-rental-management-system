const express = require('express');
const {
  getDriverDashboard,
  updateDriverAvailability,
  updateDriverTripStatus,
} = require('../controllers/driverController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('driver', 'admin'));

router.get('/dashboard', getDriverDashboard);
router.patch('/availability', updateDriverAvailability);
router.patch('/trips/:id/status', updateDriverTripStatus);

module.exports = router;
