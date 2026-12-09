const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const mongoose = require('mongoose');

// @desc    Create a new booking (Household only)
// @route   POST /api/bookings
const createBooking = async (req, res) => {
  try {
    const workerProfileId = req.body.workerProfileId || req.body.workerId || req.body.worker;
    const scheduledDate = req.body.scheduledDate || req.body.date || req.body.serviceDate;
    const timeSlot = req.body.timeSlot || req.body.slot;
    const address = req.body.address || req.body.location;
    const issueDescription = req.body.issueDescription || req.body.description || req.body.notes || '';

    if (!workerProfileId || !scheduledDate || !timeSlot || !address) {
      return res.status(400).json({ message: 'Please fill in all required booking fields' });
    }

    // Support looking up by either WorkerProfile._id OR User._id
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

    const booking = await Booking.create({
      household: req.user._id,
      worker: workerProfile.user._id,
      workerProfile: workerProfile._id,
      category: workerProfile.category,
      scheduledDate,
      timeSlot,
      address,
      issueDescription,
      amount: workerProfile.hourlyRate,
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

    const bookings = await Booking.find(filter)
      .populate('household', 'name phone address')
      .populate('worker', 'name phone')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update booking status (Accept / Reject / Complete / Cancel)
// @route   PATCH /api/bookings/:id/status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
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
  updateBookingStatus,
};