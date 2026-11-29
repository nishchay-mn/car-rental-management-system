const express = require('express');
const {
  getCars,
  getAvailableCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
} = require('../controllers/carController');
const { protect, authorize } = require('../middleware/auth');
const { uploadCarImages } = require('../middleware/upload');

const router = express.Router();

router.get('/', getCars);
router.get('/available', getAvailableCars);
router.get('/:id', getCarById);

router.post('/', protect, authorize('admin'), uploadCarImages.array('imageFiles', 6), createCar);
router.put('/:id', protect, authorize('admin'), uploadCarImages.array('imageFiles', 6), updateCar);
router.delete('/:id', protect, authorize('admin'), deleteCar);

module.exports = router;
