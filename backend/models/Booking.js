const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    household: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    workerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkerProfile',
    },
    category: {
      type: String,
      required: true,
    },
    scheduledDate: {
      type: String,
      required: true, // e.g., "2026-12-12"
    },
    timeSlot: {
      type: String,
      required: true, // e.g., "10:00 AM - 12:00 PM"
    },
    address: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
    // Add this inside your bookingSchema object in backend/models/Booking.js
    completionOtp: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);