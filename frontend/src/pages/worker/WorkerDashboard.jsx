import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../../api/axios';
import { paymentStatusColors } from '../../utils/payment';

const WorkerDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // OTP Modal state for completing jobs
  const [otpBookingId, setOtpBookingId] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [submittingOtp, setSubmittingOtp] = useState(false);

  const fetchData = async () => {
    try {
      const [profileRes, bookingsRes] = await Promise.all([
        API.get('/workers/me').catch(() => ({ data: null })),
        API.get('/bookings/my'),
      ]);
      setProfile(profileRes.data);
      setBookings(bookingsRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleAvailability = async () => {
    try {
      const { data } = await API.patch('/workers/availability');
      setProfile((prev) => ({ ...prev, isAvailable: data.isAvailable }));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update availability');
    }
  };

  const handleStatusUpdate = async (bookingId, status) => {
    if (status === 'Completed') {
      setOtpBookingId(bookingId);
      setOtpInput('');
      setOtpError('');
      return;
    }

    try {
      await API.patch(`/bookings/${bookingId}/status`, { status });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update booking');
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otpInput.trim()) {
      setOtpError('Please enter the 4-digit PIN');
      return;
    }

    setSubmittingOtp(true);
    setOtpError('');

    try {
      await API.patch(`/bookings/${otpBookingId}/status`, {
        status: 'Completed',
        otp: otpInput.trim(),
      });
      setOtpBookingId(null);
      setOtpInput('');
      fetchData();
    } catch (err) {
      setOtpError(
        err.response?.data?.message || 'Invalid 4-digit PIN. Ask the household for their service PIN.'
      );
    } finally {
      setSubmittingOtp(false);
    }
  };

  const completedJobs = bookings.filter((b) => b.status === 'Completed');
  const totalEarnings = completedJobs.reduce((sum, b) => sum + b.amount, 0);

  if (loading) return <div className="p-8 text-slate-500">Loading dashboard...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {!profile ? (
        <div className="bg-amber-50 border border-amber-300 p-6 rounded-xl mb-6 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-amber-900">Complete Your Worker Profile First</h2>
            <p className="text-sm text-amber-800">
              Households cannot see or book you until you set up your service profile.
            </p>
          </div>
          <Link
            to="/worker/profile"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm"
          >
            Setup Profile
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold">Availability</p>
              <p className={`text-lg font-bold ${profile.isAvailable ? 'text-green-600' : 'text-red-500'}`}>
                {profile.isAvailable ? 'Available' : 'Busy / Offline'}
              </p>
            </div>
            <button
              onClick={handleToggleAvailability}
              className="bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-slate-700 cursor-pointer"
            >
              Toggle
            </button>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase font-semibold">Completed Jobs</p>
            <p className="text-2xl font-bold text-slate-800">{completedJobs.length}</p>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase font-semibold">Estimated Earnings</p>
            <p className="text-2xl font-bold text-green-600">₹{totalEarnings}</p>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold text-slate-800 mb-4">Incoming & Active Bookings</h2>

      {bookings.length === 0 ? (
        <div className="bg-white p-8 rounded-xl text-center text-slate-500">
          No booking requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold text-lg text-slate-800">{b.household?.name}</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {b.status}
                  </span>
                  {b.paymentStatus && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        paymentStatusColors[b.paymentStatus] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.paymentStatus}
                    </span>
                  )}
                </div>
                {b.household?.householdType && (
                  <p className="text-sm text-slate-600">Home Type: {b.household.householdType}</p>
                )}
                <p className="text-sm text-slate-600">Phone: {b.household?.phone}</p>
                <p className="text-sm text-slate-600">
                  Date & Slot: <span className="font-medium">{b.scheduledDate}</span> ({b.timeSlot})
                </p>
                <p className="text-sm text-slate-500">Address: {b.address}</p>
                {(b.issueDescription || b.notes) && (
                  <p className="text-xs text-slate-500 mt-1">
                    Issue: {b.issueDescription || b.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-between items-end gap-2">
                <div className="text-right">
                  <span className="text-lg font-bold text-slate-800">₹{b.amount}</span>
                  {b.advanceAmount > 0 && (
                    <p className="text-[11px] text-slate-500">
                      Advance ₹{b.advanceAmount} · Balance ₹{b.balanceAmount}
                    </p>
                  )}
                </div>

                {b.status === 'Pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatusUpdate(b._id, 'Accepted')}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(b._id, 'Rejected')}
                      className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {b.status === 'Accepted' && (
                  <button
                    onClick={() => handleStatusUpdate(b._id, 'Completed')}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4-Digit Completion PIN Modal */}
      {otpBookingId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-1">Verify Job Completion</h3>
            <p className="text-xs text-slate-500 mb-4">
              Ask the household for their 4-digit Service Completion PIN to mark this job completed.
            </p>

            {otpError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2.5 mb-3">
                {otpError}
              </div>
            )}

            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  4-Digit Service PIN
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 4829"
                  required
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-center text-lg font-bold tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOtpBookingId(null)}
                  className="flex-1 border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOtp}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingOtp ? 'Verifying...' : 'Confirm Complete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerDashboard;