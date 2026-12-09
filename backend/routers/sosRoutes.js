const express = require('express');
const router = express.Router();
const {
  raiseSos,
  getMySosAlerts,
  getAllSosAlerts,
  updateSosStatus,
} = require('../controllers/sosController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.post('/', protect, authorizeRoles('household', 'worker'), raiseSos);
router.get('/my', protect, getMySosAlerts);
router.get('/', protect, authorizeRoles('admin'), getAllSosAlerts);
router.patch('/:id', protect, authorizeRoles('admin'), updateSosStatus);

module.exports = router;
