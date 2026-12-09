const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { userResponse, escapeRegex } = require('../utils/userResponse');

const HOUSEHOLD_TYPES = ['Apartment', 'Independent House', 'Villa', 'PG / Hostel', 'Office / Shop'];

// @desc    Register a new user (household, worker, or admin)
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, address, householdType } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Please fill all required fields' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Only allow household or worker during public registration
    const assignedRole = role === 'worker' ? 'worker' : 'household';

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: assignedRole,
      address: address || '',
      householdType:
        assignedRole === 'household' && HOUSEHOLD_TYPES.includes(householdType) ? householdType : '',
    });

    res.status(201).json(userResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user & get token (accepts email OR username in the `email` field)
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { password } = req.body;
    const identifier = String(req.body.identifier || req.body.email || '').trim();

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Please enter your email/username and password' });
    }

    const user = identifier.includes('@')
      ? await User.findOne({ email: identifier.toLowerCase() })
      : await User.findOne({ username: { $regex: `^${escapeRegex(identifier)}$`, $options: 'i' } });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Your account is blocked. Contact Admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    res.json(userResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  res.json(req.user);
};

module.exports = { registerUser, loginUser, getMe, HOUSEHOLD_TYPES };