const express = require('express');
const {
  getDashboardAnalytics,
  getSettings,
  updateSettings,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/settings', getSettings);
router.get('/dashboard', protect, authorize('admin'), getDashboardAnalytics);
router.put('/settings', protect, authorize('admin'), updateSettings);

module.exports = router;
