import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useCategories from '../../hooks/useCategories';
import DemoPaymentModal from '../../components/common/DemoPaymentModal';
import { splitAmount, ADVANCE_PERCENT } from '../../utils/payment';
import { WORK_TYPES, SKILL_LEVELS } from '../../utils/types';

const SORT_OPTIONS = ['rating', 'price_low', 'price_high', 'experience', 'reviews', 'newest', 'nearest'];

// How many words of the household's address appear in the worker's service area
const areaMatchScore = (workerArea, address) => {
  const words = String(address || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  const area = String(workerArea || '').toLowerCase();
  return words.reduce((score, word) => (area.includes(word) ? score + 1 : score), 0);
};

const TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
];

const BrowseWorkers = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState([]);
  const { categoryNames } = useCategories(); // live list (updates when admin adds a category)
  const [loading, setLoading] = useState(true);

  // Search, Filter & Sort state (can be pre-filled from the URL, e.g. by the assistant)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedWorkType, setSelectedWorkType] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [sortBy, setSortBy] = useState('rating');

  // Demo advance payment step
  const [showPayment, setShowPayment] = useState(false);

  // Booking modal state
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingData, setBookingData] = useState({
    scheduledDate: '',
    timeSlot: TIME_SLOTS[0],
    address: '',
    issueDescription: '',
  });

  // Reviews modal state
  const [reviewsWorker, setReviewsWorker] = useState(null);
  const [workerReviews, setWorkerReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const workersRes = await API.get('/workers');
        setWorkers(workersRes.data || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  // Apply filters passed in the URL (?category=Plumber&q=Vidyanagar&sort=price_low ...),
  // e.g. when the assistant opens this page. Done during render when the URL changes.
  const searchKey = searchParams.toString();
  const [appliedSearchKey, setAppliedSearchKey] = useState('');
  if (searchKey && searchKey !== appliedSearchKey) {
    setAppliedSearchKey(searchKey);
    const workType = searchParams.get('workType');
    const skill = searchParams.get('skill');
    const sort = searchParams.get('sort');
    setSelectedCategory(searchParams.get('category') || '');
    setSearchQuery(searchParams.get('q') || '');
    setSelectedCity('');
    setSelectedWorkType(WORK_TYPES.includes(workType) ? workType : '');
    setSelectedSkill(SKILL_LEVELS.includes(skill) ? skill : '');
    setSortBy(SORT_OPTIONS.includes(sort) ? sort : 'rating');
  }

  // Fetch booked slots whenever worker or date changes
  useEffect(() => {
    const fetchBookedSlots = async () => {
      if (!selectedWorker || !bookingData.scheduledDate) {
        setBookedSlots([]);
        return;
      }

      setLoadingSlots(true);
      try {
        const { data } = await API.get(
          `/bookings/booked-slots/${selectedWorker._id}?date=${bookingData.scheduledDate}`
        );
        const taken = data || [];
        setBookedSlots(taken);

        // Auto-select the first available slot if current selection is taken
        if (taken.includes(bookingData.timeSlot)) {
          const firstFree = TIME_SLOTS.find((slot) => !taken.includes(slot));
          if (firstFree) {
            setBookingData((prev) => ({ ...prev, timeSlot: firstFree }));
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchBookedSlots();
  }, [selectedWorker, bookingData.scheduledDate]);

  // Unique city/location list from available workers
  const cities = useMemo(() => {
    const unique = new Set(
      workers.map((w) => (w.city || w.location || '').trim()).filter(Boolean)
    );
    return Array.from(unique);
  }, [workers]);

  // All admin-created categories + any older category a worker still uses (case-insensitive unique)
  const categoryOptions = useMemo(() => {
    const seen = new Map();
    [
      ...categoryNames,
      ...workers.map((w) => (typeof w.category === 'object' ? w.category?.name : w.category)),
    ]
      .filter(Boolean)
      .forEach((name) => {
        const key = name.trim().toLowerCase();
        if (!seen.has(key)) seen.set(key, name.trim());
      });
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [categoryNames, workers]);

  // Filtered & sorted workers list
  const filteredWorkers = useMemo(() => {
    return workers
      .filter((w) => {
        const catName = typeof w.category === 'object' ? w.category?.name : w.category;
        const workerCity = (w.city || w.location || '').trim();
        const name = (w.user?.name || w.name || '').toLowerCase();
        const bio = (w.bio || '').toLowerCase();
        const q = searchQuery.toLowerCase().trim();

        const matchesCategory =
          !selectedCategory || (catName || '').toLowerCase() === selectedCategory.toLowerCase();
        const matchesCity =
          !selectedCity || workerCity.toLowerCase() === selectedCity.toLowerCase();
        const matchesWorkType = !selectedWorkType || w.workType === selectedWorkType;
        const matchesSkill = !selectedSkill || w.skillLevel === selectedSkill;
        const matchesQuery =
          !q ||
          name.includes(q) ||
          bio.includes(q) ||
          workerCity.toLowerCase().includes(q) ||
          (catName || '').toLowerCase().includes(q);

        return matchesCategory && matchesCity && matchesWorkType && matchesSkill && matchesQuery;
      })
      .sort((a, b) => {
        const byRating = (b.rating || 0) - (a.rating || 0) || (b.numReviews || 0) - (a.numReviews || 0);
        if (sortBy === 'price_low') return (a.hourlyRate || 0) - (b.hourlyRate || 0);
        if (sortBy === 'price_high') return (b.hourlyRate || 0) - (a.hourlyRate || 0);
        if (sortBy === 'experience') return (b.experience || 0) - (a.experience || 0);
        if (sortBy === 'reviews') return (b.numReviews || 0) - (a.numReviews || 0) || byRating;
        if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        if (sortBy === 'nearest') {
          return (
            areaMatchScore(b.location, user?.address) - areaMatchScore(a.location, user?.address) ||
            byRating
          );
        }
        return byRating;
      });
  }, [workers, searchQuery, selectedCategory, selectedCity, selectedWorkType, selectedSkill, sortBy, user]);

  const openBookingModal = (worker) => {
    setSelectedWorker(worker);
    setBookedSlots([]);
    setBookingError('');
    setBookingData({
      scheduledDate: '',
      timeSlot: TIME_SLOTS[0],
      address: '',
      issueDescription: '',
    });
  };

  const openReviewsModal = async (worker) => {
    setReviewsWorker(worker);
    setWorkerReviews([]);
    setLoadingReviews(true);
    try {
      const targetId = worker.user?._id || worker._id;
      const { data } = await API.get(`/reviews/${targetId}`);
      setWorkerReviews(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReviews(false);
    }
  };

  // Step 1: validate the form, then open the demo payment window for the 40% advance
  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (bookedSlots.includes(bookingData.timeSlot)) {
      setBookingError('This time slot is already booked. Please choose another slot.');
      return;
    }
    setBookingError('');
    setShowPayment(true);
  };

  // Step 2: the booking is created together with the (demo) advance payment
  const handleAdvancePayment = async (paymentMethod) => {
    setBookingLoading(true);
    try {
      const { data } = await API.post('/bookings', {
        workerProfileId: selectedWorker._id,
        scheduledDate: bookingData.scheduledDate,
        timeSlot: bookingData.timeSlot,
        address: bookingData.address,
        issueDescription: bookingData.issueDescription,
        paymentMethod,
      });
      return data.payments?.[0]?.transactionId;
    } finally {
      setBookingLoading(false);
    }
  };

  const handlePaymentDone = () => {
    setShowPayment(false);
    setSelectedWorker(null);
    navigate('/household/bookings');
  };

  const handlePaymentBack = () => {
    setShowPayment(false);
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Find Trusted Local Workers</h1>
        <p className="text-sm text-slate-500">
          Browse verified professionals near you and book instant home services.
        </p>
      </div>

      {/* Search, Category, City & Sort Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search name, skill, or area..."
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All Service Categories</option>
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All Locations / Areas</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        <select
          value={selectedWorkType}
          onChange={(e) => setSelectedWorkType(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All Work Types</option>
          {WORK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={selectedSkill}
          onChange={(e) => setSelectedSkill(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All Skill Levels</option>
          {SKILL_LEVELS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="rating">Sort: Highest Rated</option>
          <option value="price_low">Sort: Lowest Price</option>
          <option value="price_high">Sort: Highest Price</option>
          <option value="experience">Sort: Most Experienced</option>
          <option value="reviews">Sort: Most Reviews</option>
          <option value="newest">Sort: Newest Workers</option>
          <option value="nearest">Sort: Nearest to My Address</option>
        </select>
      </div>

      {/* Workers Grid */}
      {loading ? (
        <p className="text-slate-500">Loading available workers...</p>
      ) : filteredWorkers.length === 0 ? (
        <div className="bg-white p-8 rounded-xl text-center text-slate-500 border border-slate-200">
          No workers match your current filters. Try clearing the search or location filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredWorkers.map((worker) => {
            const catName =
              typeof worker.category === 'object' ? worker.category?.name : worker.category;
            const workerName = worker.user?.name || worker.name;
            const workerLocation = worker.city || worker.location;

            return (
              <div
                key={worker._id}
                className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{workerName}</h3>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {catName}
                        </span>
                        {worker.skillLevel && (
                          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {worker.skillLevel}
                          </span>
                        )}
                        {worker.workType && (
                          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {worker.workType}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openReviewsModal(worker)}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg cursor-pointer"
                      title="Click to read customer reviews"
                    >
                      ⭐ {worker.numReviews > 0 ? `${worker.rating} (${worker.numReviews})` : 'New'}
                    </button>
                  </div>

                  {worker.bio && (
                    <p className="text-sm text-slate-600 mt-3 line-clamp-2">{worker.bio}</p>
                  )}

                  <div className="mt-3 space-y-1 text-xs text-slate-500">
                    {workerLocation && <p>📍 {workerLocation}</p>}
                    <p>💼 {worker.experience || 1} yrs experience</p>
                    <p className="text-sm font-bold text-slate-800 pt-1">
                      ₹{worker.hourlyRate} / visit
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => openBookingModal(worker)}
                  disabled={!worker.isAvailable}
                  className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-semibold py-2.5 rounded-lg text-sm cursor-pointer"
                >
                  {worker.isAvailable ? 'Book Now' : 'Currently Unavailable'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {selectedWorker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-800">
              Book {selectedWorker.user?.name || selectedWorker.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {typeof selectedWorker.category === 'object'
                ? selectedWorker.category?.name
                : selectedWorker.category}{' '}
              • ₹{selectedWorker.hourlyRate}/visit
            </p>

            {(() => {
              const { advance, balance } = splitAmount(selectedWorker.hourlyRate);
              return (
                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
                    <p className="text-amber-800">Pay now ({ADVANCE_PERCENT}%)</p>
                    <p className="text-sm font-bold text-amber-900">₹{advance}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="text-slate-500">After work ({100 - ADVANCE_PERCENT}%)</p>
                    <p className="text-sm font-bold text-slate-800">₹{balance}</p>
                  </div>
                </div>
              );
            })()}

            {bookingError && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-lg p-2.5 mb-3">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Date
                </label>
                <input
                  type="date"
                  min={todayStr}
                  required
                  value={bookingData.scheduledDate}
                  onChange={(e) =>
                    setBookingData({ ...bookingData, scheduledDate: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Time Slot</label>
                  {loadingSlots && (
                    <span className="text-[11px] text-slate-400">Checking availability...</span>
                  )}
                </div>
                <select
                  value={bookingData.timeSlot}
                  onChange={(e) => setBookingData({ ...bookingData, timeSlot: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {TIME_SLOTS.map((slot) => {
                    const isTaken = bookedSlots.includes(slot);
                    return (
                      <option key={slot} value={slot} disabled={isTaken}>
                        {slot} {isTaken ? '(Already Booked)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Complete Address
                </label>
                <input
                  type="text"
                  required
                  placeholder="House no, street, area..."
                  value={bookingData.address}
                  onChange={(e) => setBookingData({ ...bookingData, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Briefly describe the work needed..."
                  value={bookingData.issueDescription}
                  onChange={(e) =>
                    setBookingData({ ...bookingData, issueDescription: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedWorker(null)}
                  className="flex-1 border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading || bookedSlots.includes(bookingData.timeSlot)}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold py-2 rounded-lg text-sm cursor-pointer disabled:opacity-50"
                >
                  {bookingLoading
                    ? 'Booking...'
                    : `Pay ₹${splitAmount(selectedWorker.hourlyRate).advance} & Book`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Demo 40% advance payment */}
      {selectedWorker && showPayment && (() => {
        const { total, advance, balance } = splitAmount(selectedWorker.hourlyRate);
        return (
          <DemoPaymentModal
            title={`Pay ${ADVANCE_PERCENT}% Advance`}
            payAmount={advance}
            rows={[
              { label: 'Service charge', value: `₹${total}` },
              { label: `Advance now (${ADVANCE_PERCENT}%)`, value: `₹${advance}`, strong: true },
              { label: `Balance after work (${100 - ADVANCE_PERCENT}%)`, value: `₹${balance}` },
            ]}
            onPay={handleAdvancePayment}
            onClose={handlePaymentBack}
            onDone={handlePaymentDone}
          />
        );
      })()}

      {/* Worker Reviews Modal */}
      {reviewsWorker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Reviews for {reviewsWorker.user?.name || reviewsWorker.name}
                </h3>
                <p className="text-xs text-slate-500">
                  ⭐ {reviewsWorker.numReviews > 0 ? `${reviewsWorker.rating} average from ${reviewsWorker.numReviews} review(s)` : 'No ratings yet'}
                </p>
              </div>
              <button
                onClick={() => setReviewsWorker(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              {loadingReviews ? (
                <p className="text-sm text-slate-500 py-4 text-center">Loading reviews...</p>
              ) : workerReviews.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No written reviews yet for this worker.
                </p>
              ) : (
                workerReviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="border border-slate-200 rounded-lg p-3 bg-slate-50"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-slate-800">
                        {rev.household?.name || 'Household Customer'}
                      </span>
                      <span className="text-xs font-semibold text-amber-600">
                        {'⭐'.repeat(rev.rating)} ({rev.rating}/5)
                      </span>
                    </div>
                    {rev.comment && <p className="text-xs text-slate-600">{rev.comment}</p>}
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setReviewsWorker(null)}
              className="mt-4 w-full border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseWorkers;