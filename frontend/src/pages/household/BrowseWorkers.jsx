import { useState, useEffect } from 'react';
import API from '../../api/axios';
import { Star, MapPin, Briefcase, IndianRupee } from 'lucide-react';

const BrowseWorkers = () => {
  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [serviceArea, setServiceArea] = useState('');
  const [loading, setLoading] = useState(true);

  // Booking modal state
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    scheduledDate: '',
    timeSlot: '09:00 AM - 11:00 AM',
    address: '',
    notes: '',
  });
  const [bookingMsg, setBookingMsg] = useState('');

  const fetchWorkers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (serviceArea) params.serviceArea = serviceArea;

      const { data } = await API.get('/workers', { params });
      setWorkers(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    API.get('/admin/categories').then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchWorkers();
  }, [selectedCategory, serviceArea]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingMsg('');
    try {
      await API.post('/bookings', {
        workerProfileId: selectedWorker._id,
        scheduledDate: bookingForm.scheduledDate,
        timeSlot: bookingForm.timeSlot,
        address: bookingForm.address.trim(),
        notes: bookingForm.notes.trim(),
      });
      setBookingMsg('Booking request sent successfully!');
      setTimeout(() => {
        setSelectedWorker(null);
        setBookingMsg('');
        setBookingForm({ scheduledDate: '', timeSlot: '09:00 AM - 11:00 AM', address: '', notes: '' });
      }, 1200);
    } catch (err) {
      setBookingMsg(err.response?.data?.message || 'Booking failed');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Find Trusted Local Workers</h1>
        <p className="text-slate-500 text-sm">Browse verified professionals near you and book instantly</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 flex flex-col sm:flex-row gap-4">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1"
        >
          <option value="">All Service Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Filter by locality / city (e.g. Hubli)"
          value={serviceArea}
          onChange={(e) => setServiceArea(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1"
        />
      </div>

      {/* Worker Grid */}
      {loading ? (
        <p className="text-slate-500">Loading available workers...</p>
      ) : workers.length === 0 ? (
        <div className="bg-white p-8 rounded-xl text-center text-slate-500">
          No verified workers found matching your filters right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workers.map((worker) => (
            <div key={worker._id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{worker.user?.name}</h3>
                    <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                      {worker.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-amber-600">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{worker.ratingAverage || 'New'}</span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 my-3 line-clamp-2">
                  {worker.bio || 'Experienced local service professional.'}
                </p>

                <div className="space-y-1.5 text-xs text-slate-500 mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{worker.serviceArea}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <span>{worker.experienceYears} yrs experience</span>
                  </div>
                  <div className="flex items-center gap-2 font-semibold text-slate-700">
                    <IndianRupee className="w-4 h-4 text-slate-400" />
                    <span>₹{worker.hourlyRate} / visit</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedWorker(worker)}
                className="w-full bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-semibold py-2 rounded-lg transition cursor-pointer"
              >
                Book Now
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {selectedWorker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-800 mb-1">
              Book {selectedWorker.user?.name}
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              {selectedWorker.category} • ₹{selectedWorker.hourlyRate}/visit
            </p>

            {bookingMsg && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 text-sm p-2.5 rounded-lg mb-3">
                {bookingMsg}
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Date</label>
                <input
                  type="date"
                  required
                  value={bookingForm.scheduledDate}
                  onChange={(e) => setBookingForm({ ...bookingForm, scheduledDate: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot</label>
                <select
                  required
                  value={bookingForm.timeSlot}
                  onChange={(e) => setBookingForm({ ...bookingForm, timeSlot: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option>09:00 AM - 11:00 AM</option>
                  <option>11:00 AM - 01:00 PM</option>
                  <option>02:00 PM - 04:00 PM</option>
                  <option>04:00 PM - 06:00 PM</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Complete Address</label>
                <input
                  type="text"
                  required
                  placeholder="House no, Street, Locality"
                  value={bookingForm.address}
                  onChange={(e) => setBookingForm({ ...bookingForm, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Description</label>
                <textarea
                  rows="2"
                  placeholder="Briefly describe what needs fixing..."
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedWorker(null)}
                  className="flex-1 border border-slate-300 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold py-2 rounded-lg text-sm cursor-pointer"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseWorkers;