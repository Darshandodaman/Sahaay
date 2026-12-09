import { useState, useEffect } from 'react';
import API from '../../api/axios';
import DemoPaymentModal from '../../components/common/DemoPaymentModal';
import { paymentStatusColors, balanceDue } from '../../utils/payment';

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Accepted: 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
  Cancelled: 'bg-slate-200 text-slate-700',
};

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Review modal state
  const [reviewBookingId, setReviewBookingId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  // Demo balance (60%) payment state
  const [payBooking, setPayBooking] = useState(null);

  const fetchBookings = async () => {
    try {
      const { data } = await API.get('/bookings/my');
      setBookings(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    try {
      await API.patch(`/bookings/${id}/status`, { status: 'Cancelled' });
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const handleBalancePayment = async (paymentMethod) => {
    const { data } = await API.post(`/bookings/${payBooking._id}/pay-balance`, { paymentMethod });
    return data.payments?.[data.payments.length - 1]?.transactionId;
  };

  const handleBalanceDone = () => {
    setPayBooking(null);
    fetchBookings();
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/reviews', { bookingId: reviewBookingId, rating, comment });
      setMsg('Review submitted!');
      setTimeout(() => {
        setReviewBookingId(null);
        setMsg('');
        setComment('');
      }, 1000);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Error submitting review');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">My Service Bookings</h1>

      {loading ? (
        <p className="text-slate-500">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white p-8 rounded-xl text-center text-slate-500">
          You haven't booked any services yet.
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
                  <h3 className="font-bold text-lg text-slate-800">
                    {typeof b.category === 'object' ? b.category?.name : b.category}
                  </h3>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      statusColors[b.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {b.status}
                  </span>
                  {b.paymentStatus && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        paymentStatusColors[b.paymentStatus] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.paymentStatus === 'Refunded' ? 'Refunded (demo)' : b.paymentStatus}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600">
                  Worker: <span className="font-medium">{b.worker?.name}</span> ({b.worker?.phone})
                </p>
                <p className="text-sm text-slate-500">
                  When: {b.scheduledDate} | {b.timeSlot}
                </p>
                <p className="text-sm text-slate-500">Address: {b.address}</p>

                {(b.issueDescription || b.notes) && (
                  <p className="text-xs text-slate-400 mt-1">
                    Note: {b.issueDescription || b.notes}
                  </p>
                )}

                {['Pending', 'Accepted'].includes(b.status) && b.completionOtp && (
                  <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs text-amber-900">
                    <span>Service Completion PIN:</span>
                    <strong className="tracking-widest text-sm font-bold text-amber-700">
                      {b.completionOtp}
                    </strong>
                  </div>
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

                {b.status === 'Completed' && balanceDue(b) > 0 && (
                  <button
                    onClick={() => setPayBooking(b)}
                    className="text-xs bg-green-600 hover:bg-green-700 text-white font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Pay Balance ₹{balanceDue(b)}
                  </button>
                )}

                {b.status === 'Pending' && (
                  <button
                    onClick={() => handleCancel(b._id)}
                    className="text-xs bg-red-50 hover:bg-red-100 text-red-600 font-semibold px-3 py-1.5 rounded-lg border border-red-200 cursor-pointer"
                  >
                    Cancel Request
                  </button>
                )}

                {b.status === 'Completed' && (
                  <button
                    onClick={() => setReviewBookingId(b._id)}
                    className="text-xs bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Rate Worker
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Demo 60% balance payment */}
      {payBooking && (
        <DemoPaymentModal
          title="Pay Remaining Balance"
          payAmount={balanceDue(payBooking)}
          rows={[
            { label: 'Service charge', value: `₹${payBooking.amount}` },
            {
              label: 'Advance paid',
              value: `- ₹${payBooking.paymentStatus === 'Advance Paid' ? payBooking.advanceAmount : 0}`,
            },
            { label: 'Balance due now', value: `₹${balanceDue(payBooking)}`, strong: true },
          ]}
          onPay={handleBalancePayment}
          onClose={() => setPayBooking(null)}
          onDone={handleBalanceDone}
        />
      )}

      {/* Review Modal */}
      {reviewBookingId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-3">Rate Your Experience</h3>
            {msg && <p className="text-sm text-green-600 mb-2">{msg}</p>}
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Rating (1 to 5)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Average</option>
                  <option value="2">2 - Poor</option>
                  <option value="1">1 - Very Bad</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Comment</label>
                <textarea
                  rows="3"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your feedback..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewBookingId(null)}
                  className="flex-1 border border-slate-300 py-2 rounded-lg text-sm cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-500 font-semibold py-2 rounded-lg text-sm cursor-pointer"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;