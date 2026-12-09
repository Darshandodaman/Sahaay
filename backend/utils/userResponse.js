const generateToken = require('./generateToken');

// Shape returned to the frontend after login / register
const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username || '',
  email: user.email,
  phone: user.phone,
  role: user.role,
  address: user.address,
  householdType: user.householdType || '',
  token: generateToken(user._id, user.role),
});

// Escape user text before putting it inside a MongoDB $regex
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { userResponse, escapeRegex };
