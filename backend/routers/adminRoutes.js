const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllWorkerProfiles,
  verifyWorker,
  getAllUsers,
  toggleBlockUser,
  createCategory,
  getCategories,
  deleteCategory,
  getAllBookings,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public route so frontend home/search can fetch categories
router.get('/categories', getCategories);

// Admin-only routes
router.get('/stats', protect, authorizeRoles('admin'), getDashboardStats);
router.get('/workers', protect, authorizeRoles('admin'), getAllWorkerProfiles);
router.patch('/workers/:id/verify', protect, authorizeRoles('admin'), verifyWorker);
router.get('/bookings', protect, authorizeRoles('admin'), getAllBookings);
router.get('/users', protect, authorizeRoles('admin'), getAllUsers);
router.patch('/users/:id/block', protect, authorizeRoles('admin'), toggleBlockUser);
router.post('/categories', protect, authorizeRoles('admin'), createCategory);
router.delete('/categories/:id', protect, authorizeRoles('admin'), deleteCategory);

module.exports = router;