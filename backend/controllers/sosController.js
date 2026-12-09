const SosAlert = require('../models/SosAlert');
const Booking = require('../models/Booking');

const toNumberOrUndefined = (value) => {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

// @desc    Raise an SOS emergency alert (Household or Worker)
// @route   POST /api/sos
const raiseSos = async (req, res) => {
  try {
    const { lat, lng, accuracy, message, bookingId } = req.body;

    // Link the alert to the booking the user is involved in right now (if any)
    const userFilter = { $or: [{ household: req.user._id }, { worker: req.user._id }] };
    let booking = null;
    if (bookingId) {
      booking = await Booking.findOne({ _id: bookingId, ...userFilter }).select('_id');
    }
    if (!booking) {
      booking = await Booking.findOne({ ...userFilter, status: 'Accepted' })
        .sort({ updatedAt: -1 })
        .select('_id');
    }

    const alert = await SosAlert.create({
      user: req.user._id,
      role: req.user.role,
      booking: booking?._id,
      location: {
        lat: toNumberOrUndefined(lat),
        lng: toNumberOrUndefined(lng),
        accuracy: toNumberOrUndefined(accuracy),
      },
      message: String(message || '').slice(0, 500),
    });

    res.status(201).json(alert);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    My own SOS alerts (so the user can see their status)
// @route   GET /api/sos/my
const getMySosAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    All SOS alerts (Admin)
// @route   GET /api/sos
const getAllSosAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find()
      .populate('user', 'name phone email address role')
      .populate('handledBy', 'name')
      .populate({
        path: 'booking',
        select: 'category scheduledDate timeSlot address status household worker',
        populate: [
          { path: 'household', select: 'name phone' },
          { path: 'worker', select: 'name phone' },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Acknowledge / resolve an SOS alert (Admin)
// @route   PATCH /api/sos/:id
const updateSosStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Acknowledged', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid SOS status' });
    }
    const alert = await SosAlert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ message: 'SOS alert not found' });
    }
    alert.status = status;
    alert.handledBy = req.user._id;
    alert.handledAt = new Date();
    await alert.save();
    res.json(alert);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { raiseSos, getMySosAlerts, getAllSosAlerts, updateSosStatus };
