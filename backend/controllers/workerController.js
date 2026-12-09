const WorkerProfile = require('../models/WorkerProfile');
const Category = require('../models/Category');
const { escapeRegex } = require('../utils/userResponse');

const WORK_TYPES = ['Full-time', 'Part-time', 'One-time Visit'];
const SKILL_LEVELS = ['Helper', 'Skilled', 'Expert'];

// Adds the field names the frontend cards use (rating, numReviews, experience, location)
const toPublicWorker = (profile) => {
  const w = profile.toObject ? profile.toObject() : profile;
  return {
    ...w,
    rating: w.ratingAverage || 0,
    numReviews: w.totalReviews || 0,
    experience: w.experienceYears || 0,
    location: w.serviceArea || '',
  };
};

// Very small "nearness" score: how many words of the worker's area appear in the given address
const areaMatchScore = (serviceArea, near) => {
  if (!near) return 0;
  const words = String(near).toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  const area = String(serviceArea || '').toLowerCase();
  return words.reduce((score, word) => (area.includes(word) ? score + 1 : score), 0);
};

const SORTERS = {
  rating: (a, b) => b.rating - a.rating || b.numReviews - a.numReviews,
  price_low: (a, b) => (a.hourlyRate || 0) - (b.hourlyRate || 0),
  price_high: (a, b) => (b.hourlyRate || 0) - (a.hourlyRate || 0),
  experience: (a, b) => b.experience - a.experience,
  reviews: (a, b) => b.numReviews - a.numReviews || b.rating - a.rating,
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
};

const sortWorkers = (workers, sortBy, near) => {
  if (sortBy === 'nearest') {
    return workers
      .map((w) => ({ w, score: areaMatchScore(w.serviceArea, near) }))
      .sort((a, b) => b.score - a.score || SORTERS.rating(a.w, b.w))
      .map(({ w }) => w);
  }
  return [...workers].sort(SORTERS[sortBy] || SORTERS.rating);
};

// @desc    Create or update worker profile
// @route   POST /api/workers/profile
const upsertWorkerProfile = async (req, res) => {
  try {
    const { category, bio, experienceYears, hourlyRate, serviceArea } = req.body;
    const workType = WORK_TYPES.includes(req.body.workType) ? req.body.workType : undefined;
    const skillLevel = SKILL_LEVELS.includes(req.body.skillLevel) ? req.body.skillLevel : undefined;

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
      if (workType) profile.workType = workType;
      if (skillLevel) profile.skillLevel = skillLevel;
      await profile.save();
    } else {
      profile = await WorkerProfile.create({
        user: req.user._id,
        category,
        bio,
        experienceYears,
        hourlyRate,
        serviceArea,
        workType,
        skillLevel,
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

// @desc    Get all verified & available workers (with optional filters + sorting)
// @route   GET /api/workers?category=Plumber&serviceArea=Hubli&workType=Part-time&skillLevel=Expert
//                         &sort=rating|price_low|price_high|experience|reviews|newest|nearest&near=Vidyanagar
const getVerifiedWorkers = async (req, res) => {
  try {
    const { category, serviceArea, workType, skillLevel, sort, near } = req.query;
    const filter = { isVerified: true, isAvailable: true };

    if (category) filter.category = { $regex: escapeRegex(category), $options: 'i' };
    if (serviceArea) filter.serviceArea = { $regex: escapeRegex(serviceArea), $options: 'i' };
    if (WORK_TYPES.includes(workType)) filter.workType = workType;
    if (SKILL_LEVELS.includes(skillLevel)) filter.skillLevel = skillLevel;

    const workers = await WorkerProfile.find(filter).populate('user', 'name email phone isBlocked');

    // Exclude workers whose base User account was blocked by Admin
    const activeWorkers = workers.filter((w) => w.user && !w.user.isBlocked).map(toPublicWorker);

    res.json(sortWorkers(activeWorkers, sort, near));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Service categories (for household filters)
// @route   GET /api/workers/categories
const getWorkerCategories = async (req, res) => {
  try {
    // case-insensitive A-Z ("cleaner" sorts next to "Carpenter", not after "Plumber")
    const categories = await Category.find()
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getWorkerCategories,
  upsertWorkerProfile,
  getMyWorkerProfile,
  toggleAvailability,
  getVerifiedWorkers,
};