const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Optional login name (used by the seeded Admin account; email also works)
    username: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['household', 'worker', 'admin'],
      default: 'household',
    },
    address: {
      type: String,
      default: '',
    },
    // Household type (only meaningful for role = household)
    householdType: {
      type: String,
      enum: ['Apartment', 'Independent House', 'Villa', 'PG / Hostel', 'Office / Shop', ''],
      default: '',
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);