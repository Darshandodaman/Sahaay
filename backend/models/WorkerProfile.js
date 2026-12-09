const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    category: {
      type: String,
      required: true,
      trim: true, // e.g., Electrician, Plumber, Cleaner
    },
    workType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'One-time Visit'],
      default: 'One-time Visit',
    },
    skillLevel: {
      type: String,
      enum: ['Helper', 'Skilled', 'Expert'],
      default: 'Skilled',
    },
    bio: {
      type: String,
      default: '',
    },
    experienceYears: {
      type: Number,
      default: 0,
    },
    hourlyRate: {
      type: Number,
      required: true,
    },
    serviceArea: {
      type: String,
      required: true, // e.g., Hubli, Varur, Vidyanagar
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false, // Admin approves this before worker appears to households
    },
    ratingAverage: {
      type: Number,
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);