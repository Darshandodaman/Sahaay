const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const { splitAmount, demoTransactionId, normalizeMethod } = require('../utils/demoPayment');

// If a booking ends without the job happening, mark the demo advance as refunded
const refundAdvanceIfPaid = (booking) => {
  if (booking.paymentStatus !== 'Advance Paid') return;
  booking.payments.push({
    type: 'Refund',
    amount: booking.advanceAmount,
    method: booking.payments.find((p) => p.type === 'Advance')?.method || 'UPI',
    transactionId: demoTransactionId('RFD'),
  });
  booking.paymentStatus = 'Refunded';
};

// @desc    Create a new booking (Household only) with double-booking check, 4-digit OTP
//          and a DEMO 40% advance payment (booking is only created once the advance is "paid")
// @route   POST /api/bookings
const createBooking = async (req, res) => {
  try {
    const workerProfileId = req.body.workerProfileId || req.body.workerId || req.body.worker;
    const scheduledDate = req.body.scheduledDate || req.body.date || req.body.serviceDate;
    const timeSlot = req.body.timeSlot || req.body.slot;
    const address = req.body.address || req.body.location;
    const notes = req.body.notes || req.body.issueDescription || req.body.description || '';

    if (!workerProfileId || !scheduledDate || !timeSlot || !address) {
      return res.status(400).json({ message: 'Please fill in all required booking fields' });
    }

    let workerProfile = await WorkerProfile.findById(workerProfileId).populate('user', 'name');
    if (!workerProfile) {
      workerProfile = await WorkerProfile.findOne({ user: workerProfileId }).populate('user', 'name');
    }

    if (!workerProfile || !workerProfile.user) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }
    if (!workerProfile.isVerified) {
      return res.status(400).json({ message: 'Worker is not verified yet' });
    }
    if (!workerProfile.isAvailable) {
      return res.status(400).json({ message: 'Worker is currently unavailable' });
    }

    // 1. Prevent double-booking on the same date & time slot
    const existingSlot = await Booking.findOne({
      worker: workerProfile.user._id,
      scheduledDate,
      timeSlot,
      status: { $in: ['Pending', 'Accepted'] },
    });

    if (existingSlot) {
      return res.status(400).json({
        message: 'This time slot is already booked for this worker. Please choose another date or slot.',
      });
    }

    // 2. Generate 4-digit OTP for job completion verification
    const completionOtp = Math.floor(1000 + Math.random() * 9000).toString();

    // 3. Demo advance payment (40%) - no real money moves
    const { total, advance, balance } = splitAmount(workerProfile.hourlyRate);
    const paymentMethod = normalizeMethod(req.body.paymentMethod);

    const booking = await Booking.create({
      household: req.user._id,
      worker: workerProfile.user._id,
      workerProfile: workerProfile._id,
      category: workerProfile.category,
      scheduledDate,
      timeSlot,
      address,
      notes,
      issueDescription: notes,
      amount: total,
      completionOtp,
      advanceAmount: advance,
      balanceAmount: balance,
      paymentStatus: 'Advance Paid',
      payments: [
        {
          type: 'Advance',
          amount: advance,
          method: paymentMethod,
          transactionId: demoTransactionId('ADV'),
        },
      ],
    });

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get bookings for logged-in user (Household or Worker)
// @route   GET /api/bookings/my
const getMyBookings = async (req, res) => {
  try {
    const filter =
      req.user.role === 'worker'
        ? { worker: req.user._id }
        : { household: req.user._id };

    const selectFields = req.user.role === 'worker' ? '-completionOtp' : '';

    const bookings = await Booking.find(filter)
      .select(selectFields)
      .populate('household', 'name phone address householdType')
      .populate('worker', 'name phone')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get already-booked time slots for a worker on a specific date
// @route   GET /api/bookings/booked-slots/:workerId?date=YYYY-MM-DD
const getBookedSlots = async (req, res) => {
  try {
    const { workerId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.json([]);
    }

    const workerProfile = await WorkerProfile.findById(workerId);
    const targetWorkerUserId = workerProfile ? workerProfile.user : workerId;

    const bookings = await Booking.find({
      worker: targetWorkerUserId,
      scheduledDate: date,
      status: { $in: ['Pending', 'Accepted'] },
    }).select('timeSlot');

    const bookedSlots = bookings.map((b) => b.timeSlot);
    res.json(bookedSlots);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update booking status (Verify OTP when worker marks completed)
// @route   PATCH /api/bookings/:id/status
const updateBookingStatus = async (req, res) => {
  try {
    const { status, otp } = req.body;
    const allowedStatuses = ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isHouseholdOwner = booking.household.toString() === req.user._id.toString();
    const isAssignedWorker = booking.worker.toString() === req.user._id.toString();

    const isAdmin = req.user.role === 'admin';

    if (!isHouseholdOwner && !isAssignedWorker && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    if (!isAdmin) {
      // Finished bookings can't be changed (except by admin)
      if (['Completed', 'Rejected', 'Cancelled'].includes(booking.status)) {
        return res.status(400).json({ message: `Booking is already ${booking.status}` });
      }
      // Households may only cancel; workers accept / reject / complete
      if (isHouseholdOwner && !isAssignedWorker && status !== 'Cancelled') {
        return res.status(403).json({ message: 'Households can only cancel a booking' });
      }
      if (isAssignedWorker && !['Accepted', 'Rejected', 'Completed'].includes(status)) {
        return res.status(403).json({ message: 'Workers can only accept, reject or complete a booking' });
      }
      if (status === 'Completed' && booking.status !== 'Accepted') {
        return res.status(400).json({ message: 'Only accepted bookings can be completed' });
      }
      if (status === 'Accepted' && booking.status !== 'Pending') {
        return res.status(400).json({ message: 'Only pending bookings can be accepted' });
      }
    }

    // Require 4-digit OTP from household when worker marks job Completed
    if (status === 'Completed' && req.user.role === 'worker' && booking.completionOtp) {
      if (!otp || otp.trim() !== booking.completionOtp) {
        return res.status(400).json({
          message: 'Invalid 4-digit completion PIN. Ask the household for their service PIN.',
        });
      }
    }

    booking.status = status;
    if (['Cancelled', 'Rejected'].includes(status)) {
      refundAdvanceIfPaid(booking);
    }
    await booking.save();

    const result = booking.toObject();
    if (req.user.role === 'worker') delete result.completionOtp;
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Pay the remaining 60% balance after the job is completed (DEMO payment)
// @route   POST /api/bookings/:id/pay-balance
const payBalance = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.household.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the household who booked can pay' });
    }
    if (booking.status !== 'Completed') {
      return res.status(400).json({ message: 'Balance can be paid only after the job is completed' });
    }
    if (booking.paymentStatus === 'Fully Paid') {
      return res.status(400).json({ message: 'This booking is already fully paid' });
    }

    // Older bookings (made before payments existed) pay the full amount now
    const amountDue =
      booking.paymentStatus === 'Advance Paid' ? booking.balanceAmount : booking.amount;

    booking.payments.push({
      type: 'Balance',
      amount: amountDue,
      method: normalizeMethod(req.body.paymentMethod),
      transactionId: demoTransactionId('BAL'),
    });
    booking.paymentStatus = 'Fully Paid';
    await booking.save();

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createBooking,
  payBalance,
  getMyBookings,
  getBookedSlots,
  updateBookingStatus,
};