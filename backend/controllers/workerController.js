const WorkerProfile = require('../models/WorkerProfile');

// @desc    Create or update worker profile
// @route   POST /api/workers/profile
const upsertWorkerProfile = async (req, res) => {
  try {
    const { category, bio, experienceYears, hourlyRate, serviceArea } = req.body;

    if (!category || !hourlyRate || !serviceArea) {
      return res.status(400).json({ message: 'Category, hourlyRate, and serviceArea are required' });
    }

    let profile = await WorkerProfile.findOne({ user: req.user._id });

    if (profile) {
      profile.category = category;
      profile.bio = bio ?? profile.bio;
      profile.experienceYears = experienceYears ?? profile.experienceYears;
      profile.hourlyRate = hourlyRate;
      profile.serviceArea = serviceArea;
      await profile.save();
    } else {
      profile = await WorkerProfile.create({
        user: req.user._id,
        category,
        bio,
        experienceYears,
        hourlyRate,
        serviceArea,
      });
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in worker's own profile
// @route   GET /api/workers/me
const getMyWorkerProfile = async (req, res) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id }).populate('user', 'name email phone');
    if (!profile) {
      return res.status(404).json({ message: 'Worker profile not created yet' });
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle worker availability (Available / Busy)
// @route   PATCH /api/workers/availability
const toggleAvailability = async (req, res) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }

    profile.isAvailable = !profile.isAvailable;
    await profile.save();

    res.json({ isAvailable: profile.isAvailable });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all verified & available workers (with optional filters)
// @route   GET /api/workers?category=Plumber&serviceArea=Hubli
const getVerifiedWorkers = async (req, res) => {
  try {
    const { category, serviceArea } = req.query;
    const filter = { isVerified: true, isAvailable: true };

    if (category) filter.category = { $regex: category, $options: 'i' };
    if (serviceArea) filter.serviceArea = { $regex: serviceArea, $options: 'i' };

    const workers = await WorkerProfile.find(filter).populate('user', 'name email phone isBlocked');

    // Exclude workers whose base User account was blocked by Admin
    const activeWorkers = workers.filter((w) => w.user && !w.user.isBlocked);

    res.json(activeWorkers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  upsertWorkerProfile,
  getMyWorkerProfile,
  toggleAvailability,
  getVerifiedWorkers,
};