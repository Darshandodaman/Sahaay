const express = require('express');
const router = express.Router();
const {
  upsertWorkerProfile,
  getMyWorkerProfile,
  toggleAvailability,
  getVerifiedWorkers,
} = require('../controllers/workerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public/Household discovery route
router.get('/', getVerifiedWorkers);

// Worker-only routes
router.post('/profile', protect, authorizeRoles('worker'), upsertWorkerProfile);
router.get('/me', protect, authorizeRoles('worker'), getMyWorkerProfile);
router.patch('/availability', protect, authorizeRoles('worker'), toggleAvailability);

module.exports = router;