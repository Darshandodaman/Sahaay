const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');

// @desc    Create a new booking (Household only) with double-booking check & 4-digit OTP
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
      amount: workerProfile.hourlyRate,
      completionOtp,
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
      .populate('household', 'name phone address')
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

    if (!isHouseholdOwner && !isAssignedWorker && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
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
    await booking.save();

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookedSlots,
  updateBookingStatus,
};