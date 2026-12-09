const mongoose = require('mongoose');

const sosAlertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['household', 'worker'],
      required: true,
    },
    // Active booking at the time of the alert (if any)
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
    location: {
      lat: Number,
      lng: Number,
      accuracy: Number,
    },
    message: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Active', 'Acknowledged', 'Resolved'],
      default: 'Active',
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    handledAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('SosAlert', sosAlertSchema);
