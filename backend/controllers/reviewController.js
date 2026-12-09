const Review = require('../models/Review');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');

// Recompute a worker's average rating & review count from all of their reviews
const recalculateWorkerRating = async (workerUserId) => {
  const reviews = await Review.find({ worker: workerUserId });
  const avg = reviews.length
    ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
    : 0;
  await WorkerProfile.findOneAndUpdate(
    { user: workerUserId },
    { ratingAverage: Number(avg.toFixed(1)), totalReviews: reviews.length }
  );
};

// @desc    Add a review for a completed booking
// @route   POST /api/reviews
const addReview = async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.household.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only review your own bookings' });
    }
    if (booking.status !== 'Completed') {
      return res.status(400).json({ message: 'You can review only after the job is completed' });
    }

    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this booking' });
    }

    const review = await Review.create({
      booking: booking._id,
      household: req.user._id,
      worker: booking.worker,
      workerProfile: booking.workerProfile,
      rating: Number(rating),
      comment: comment || '',
    });

    // Update worker average rating & review count (fields that exist on WorkerProfile)
    await recalculateWorkerRating(booking.worker);

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all reviews for a worker
// @route   GET /api/reviews/:workerId
const getWorkerReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      $or: [{ worker: req.params.workerId }, { workerProfile: req.params.workerId }],
    })
      .populate('household', 'name')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  recalculateWorkerRating,
  addReview,
  getWorkerReviews,
};