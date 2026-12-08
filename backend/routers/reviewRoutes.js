const express = require('express');
const router = express.Router();
const { addReview, getWorkerReviews } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('household'), addReview);
router.get('/:workerId', getWorkerReviews);

module.exports = router;