const express = require('express');
const router = express.Router();
const { addReview, getWorkerReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

const householdOnly = (req, res, next) => {
  if (req.user && req.user.role === 'household') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied: Households only' });
};

router.post('/', protect, householdOnly, addReview);
router.get('/:workerId', getWorkerReviews);

module.exports = router;