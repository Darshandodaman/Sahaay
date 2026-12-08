const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Booking = require('../models/Booking');
const Category = require('../models/Category');

// @desc    Get Admin Dashboard summary counts
// @route   GET /api/admin/stats
const getDashboardStats = async (req, res) => {
  try {
    const totalHouseholds = await User.countDocuments({ role: 'household' });
    const totalWorkers = await User.countDocuments({ role: 'worker' });
    const pendingVerifications = await WorkerProfile.countDocuments({ isVerified: false });
    const totalBookings = await Booking.countDocuments();

    res.json({
      totalHouseholds,
      totalWorkers,
      pendingVerifications,
      totalBookings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all worker profiles (verified & unverified)
// @route   GET /api/admin/workers
const getAllWorkerProfiles = async (req, res) => {
  try {
    const workers = await WorkerProfile.find().populate('user', 'name email phone isBlocked');
    res.json(workers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve or reject/revoke worker verification
// @route   PATCH /api/admin/workers/:id/verify
const verifyWorker = async (req, res) => {
  try {
    const { isVerified } = req.body; // true or false
    const profile = await WorkerProfile.findById(req.params.id);

    if (!profile) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }

    profile.isVerified = Boolean(isVerified);
    await profile.save();

    res.json({ message: `Worker verification set to ${profile.isVerified}`, profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all users (households & workers)
// @route   GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } }).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Block or unblock a user
// @route   PATCH /api/admin/users/:id/block
const toggleBlockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({ message: `User ${user.isBlocked ? 'blocked' : 'unblocked'}`, isBlocked: user.isBlocked });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add a new service category
// @route   POST /api/admin/categories
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name is required' });

    const exists = await Category.findOne({ name: { $regex: `^${name}$`, $options: 'i' } });
    if (exists) return res.status(400).json({ message: 'Category already exists' });

    const category = await Category.create({ name, description });
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all service categories
// @route   GET /api/admin/categories
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a service category
// @route   DELETE /api/admin/categories/:id
const deleteCategory = async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getAllWorkerProfiles,
  verifyWorker,
  getAllUsers,
  toggleBlockUser,
  createCategory,
  getCategories,
  deleteCategory,
};