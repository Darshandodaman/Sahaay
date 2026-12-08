const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('household'), createBooking);
router.get('/my', protect, getMyBookings);
router.patch('/:id/status', protect, updateBookingStatus);

module.exports = router;