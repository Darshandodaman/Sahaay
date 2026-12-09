const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Advance', 'Balance', 'Refund'],
      required: true,
    },
    amount: { type: Number, required: true },
    method: { type: String, default: 'UPI' }, // UPI | Card | Cash (demo only)
    transactionId: { type: String, required: true },
    isDemo: { type: Boolean, default: true },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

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
    completionOtp: {
      type: String,
      required: true,
    },

    // ---- Demo payments: 40% advance at booking, 60% balance after completion ----
    advanceAmount: {
      type: Number,
      default: 0,
    },
    balanceAmount: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Advance Paid', 'Fully Paid', 'Refunded'],
      default: 'Unpaid',
    },
    payments: [paymentSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);