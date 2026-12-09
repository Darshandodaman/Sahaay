const express = require('express');
const router = express.Router();
const {
  upsertWorkerProfile,
  getMyWorkerProfile,
  toggleAvailability,
  getVerifiedWorkers,
  getWorkerCategories,
} = require('../controllers/workerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public/Household discovery route
router.get('/', getVerifiedWorkers);
router.get('/categories', getWorkerCategories);

// Worker-only routes
router.post('/profile', protect, authorizeRoles('worker'), upsertWorkerProfile);
router.get('/me', protect, authorizeRoles('worker'), getMyWorkerProfile);
router.patch('/availability', protect, authorizeRoles('worker'), toggleAvailability);

module.exports = router;