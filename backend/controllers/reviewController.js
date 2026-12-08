const Review = require('../models/Review');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');

// @desc    Add a review for a completed booking
// @route   POST /api/reviews
const addReview = async (req, res) => {
  try {
    const { bookingId, workerProfileId, rating, comment } = req.body;

    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this booking' });
    }

    const review = await Review.create({
      booking: bookingId,
      household: req.user._id,
      workerProfile: workerProfileId,
      rating: Number(rating),
      comment: comment || '',
    });

    // Update worker average rating & review count
    const reviews = await Review.find({ workerProfile: workerProfileId });
    const avgRating =
      reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;

    await WorkerProfile.findByIdAndUpdate(workerProfileId, {
      rating: avgRating.toFixed(1),
      numReviews: reviews.length,
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all reviews for a worker
// @route   GET /api/reviews/:workerId
const getWorkerReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ workerProfile: req.params.workerId })
      .populate('household', 'name')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addReview,
  getWorkerReviews,
};