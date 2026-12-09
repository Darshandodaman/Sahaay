const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookedSlots,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

const householdOnly = (req, res, next) => {
  if (req.user && req.user.role === 'household') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied: Households only' });
};

router.post('/', protect, householdOnly, createBooking);
router.get('/my', protect, getMyBookings);
router.get('/booked-slots/:workerId', protect, getBookedSlots);
router.patch('/:id/status', protect, updateBookingStatus);

module.exports = router;