import { useState, useEffect, useMemo } from 'react';
import API from '../../api/axios';
import { paymentStatusColors } from '../../utils/payment';
import { notifyCategoriesChanged } from '../../hooks/useCategories';

const sosStatusColors = {
  Active: 'bg-red-100 text-red-700',
  Acknowledged: 'bg-yellow-100 text-yellow-800',
  Resolved: 'bg-green-100 text-green-700',
};

// "Showing X of Y" line with a clear button, used above each filtered table
const FilterSummary = ({ shown, total, onClear, active }) => (
  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
    <span>
      Showing {shown} of {total}
    </span>
    {active && (
      <button onClick={onClear} className="text-amber-600 hover:text-amber-700 font-semibold cursor-pointer">
        Clear filters
      </button>
    )}
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalHouseholds: 0,
    totalWorkers: 0,
    pendingVerifications: 0,
    totalBookings: 0,
    activeSos: 0,
    advanceCollected: 0,
    balanceCollected: 0,
    refunded: 0,
  });
  const [workers, setWorkers] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [showResolvedSos, setShowResolvedSos] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchSosAlerts = async () => {
    try {
      const { data } = await API.get('/sos');
      setSosAlerts(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await API.get('/admin/categories');
      setCategories(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchAllAdminData = async () => {
    try {
      const [statsRes, workersRes, usersRes, catRes, bookingsRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/workers'),
        API.get('/admin/users'),
        API.get('/admin/categories'),
        API.get('/admin/bookings').catch(() => ({ data: [] })),
      ]);
      setStats(statsRes.data);
      setWorkers(workersRes.data);
      setUsers(usersRes.data);
      setCategories(catRes.data);
      setBookings(bookingsRes.data);
      fetchSosAlerts();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAdminData();
    // Check for new SOS alerts (and category changes made by other admins) every 10 seconds
    const timer = setInterval(() => {
      fetchSosAlerts();
      fetchCategories();
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount, then poll
  }, []);

  const handleSosStatus = async (id, status) => {
    try {
      await API.patch(`/sos/${id}`, { status });
      fetchSosAlerts();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating SOS alert');
    }
  };

  const openSos = sosAlerts.filter((a) => a.status !== 'Resolved');
  const visibleSos = showResolvedSos ? sosAlerts : openSos;

  // ---- Category manager feedback ----
  const [categoryMsg, setCategoryMsg] = useState(null); // { type: 'success' | 'error', text }
  const [savingCategory, setSavingCategory] = useState(false);

  // ---- Table filters ----
  const [workerFilters, setWorkerFilters] = useState({ q: '', category: '', status: '' });
  const [bookingFilters, setBookingFilters] = useState({ q: '', service: '', status: '', payment: '' });
  const [userFilters, setUserFilters] = useState({ q: '', role: '', status: '' });

  const includesText = (q, ...values) =>
    !q || values.some((v) => String(v || '').toLowerCase().includes(q.toLowerCase().trim()));

  // unique values, case-insensitive ("cleaner" and "Cleaner" count once)
  const uniqueValues = (items) => {
    const seen = new Map();
    items.filter(Boolean).forEach((v) => {
      const key = String(v).trim().toLowerCase();
      if (!seen.has(key)) seen.set(key, String(v).trim());
    });
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  };
  const sameText = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

  // Filter options = every created category + any older value still used by workers/bookings
  const categoryNames = useMemo(() => categories.map((c) => c.name), [categories]);
  const workerCategories = useMemo(
    () => uniqueValues([...categoryNames, ...workers.map((w) => w.category)]),
    [categoryNames, workers]
  );
  const bookingServices = useMemo(
    () => uniqueValues([...categoryNames, ...bookings.map((b) => b.category)]),
    [categoryNames, bookings]
  );

  const filteredWorkers = useMemo(
    () =>
      workers.filter((w) => {
        const { q, category, status } = workerFilters;
        return (
          includesText(q, w.user?.name, w.serviceArea, w.category) &&
          (!category || sameText(w.category, category)) &&
          (!status || (status === 'Verified' ? w.isVerified : !w.isVerified))
        );
      }),
    [workers, workerFilters]
  );

  const filteredBookings = useMemo(
    () =>
      bookings.filter((b) => {
        const { q, service, status, payment } = bookingFilters;
        return (
          includesText(q, b.household?.name, b.worker?.name, b.address, b.scheduledDate) &&
          (!service || sameText(b.category, service)) &&
          (!status || b.status === status) &&
          (!payment || (b.paymentStatus || 'Unpaid') === payment)
        );
      }),
    [bookings, bookingFilters]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        const { q, role, status } = userFilters;
        return (
          includesText(q, u.name, u.email, u.phone) &&
          (!role || u.role === role) &&
          (!status || (status === 'Blocked' ? u.isBlocked : !u.isBlocked))
        );
      }),
    [users, userFilters]
  );

  const filterInputClass =
    'border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500';
  const filterSelectClass = 'border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';

  const handleVerifyWorker = async (profileId, isVerified) => {
    try {
      await API.patch(`/admin/workers/${profileId}/verify`, { isVerified });
      fetchAllAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating verification');
    }
  };

  const handleToggleBlock = async (userId) => {
    try {
      await API.patch(`/admin/users/${userId}/block`);
      fetchAllAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating user status');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) {
      setCategoryMsg({ type: 'error', text: 'Enter a category name first.' });
      return;
    }
    setSavingCategory(true);
    setCategoryMsg(null);
    try {
      const { data } = await API.post('/admin/categories', { name });
      setNewCategory('');
      setCategoryMsg({
        type: 'success',
        text: `"${data.name}" created. It is now live in all category filters and worker profiles.`,
      });
      await fetchCategories();
      notifyCategoriesChanged();
    } catch (err) {
      setCategoryMsg({ type: 'error', text: err.response?.data?.message || 'Error adding category' });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    const warning =
      cat.workerCount > 0
        ? `${cat.workerCount} worker(s) use "${cat.name}". They keep their profile, but "${cat.name}" will no longer appear as a choice. Delete it?`
        : `Delete the category "${cat.name}"?`;
    if (!window.confirm(warning)) return;

    setCategoryMsg(null);
    try {
      const { data } = await API.delete(`/admin/categories/${cat._id}`);
      setCategoryMsg({ type: 'success', text: data.message || 'Category deleted' });
      await fetchCategories();
      notifyCategoriesChanged();
    } catch (err) {
      setCategoryMsg({ type: 'error', text: err.response?.data?.message || 'Error deleting category' });
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading Admin Panel...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Admin Control Panel</h1>
        <p className="text-sm text-slate-500">Verify workers, manage categories, and monitor platform activity</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Households</p>
          <p className="text-2xl font-bold text-slate-800">{stats.totalHouseholds}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Workers</p>
          <p className="text-2xl font-bold text-slate-800">{stats.totalWorkers}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Pending Approvals</p>
          <p className="text-2xl font-bold text-amber-600">{stats.pendingVerifications}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Total Bookings</p>
          <p className="text-2xl font-bold text-green-600">{stats.totalBookings}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Open SOS Alerts</p>
          <p className={`text-2xl font-bold ${openSos.length ? 'text-red-600' : 'text-slate-800'}`}>
            {openSos.length}
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Advance Collected (Demo)</p>
          <p className="text-2xl font-bold text-slate-800">₹{stats.advanceCollected || 0}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Balance Collected (Demo)</p>
          <p className="text-2xl font-bold text-green-600">₹{stats.balanceCollected || 0}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-semibold">Refunded (Demo)</p>
          <p className="text-2xl font-bold text-slate-500">₹{stats.refunded || 0}</p>
        </div>
      </div>

      {/* SOS Emergency Alerts */}
      <div
        className={`bg-white p-6 rounded-xl shadow-sm border ${
          openSos.length ? 'border-red-300' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between mb-4 gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">SOS Emergency Alerts</h2>
            <p className="text-xs text-slate-500">Refreshes automatically every 10 seconds</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showResolvedSos}
              onChange={(e) => setShowResolvedSos(e.target.checked)}
            />
            Show resolved
          </label>
        </div>

        {visibleSos.length === 0 ? (
          <p className="text-sm text-slate-500">No open SOS alerts.</p>
        ) : (
          <div className="space-y-3">
            {visibleSos.map((a) => {
              const hasLocation = a.location?.lat != null && a.location?.lng != null;
              const otherParty =
                a.role === 'household' ? a.booking?.worker : a.booking?.household;
              return (
                <div
                  key={a._id}
                  className={`border rounded-lg p-4 flex flex-col sm:flex-row justify-between gap-3 ${
                    a.status === 'Active' ? 'border-red-300 bg-red-50' : 'border-slate-200'
                  }`}
                >
                  <div className="text-sm space-y-0.5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-slate-800">{a.user?.name || 'Unknown user'}</span>
                      <span className="text-xs capitalize text-slate-500">({a.role})</span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          sosStatusColors[a.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      Phone:{' '}
                      <a href={`tel:${a.user?.phone}`} className="font-medium text-amber-700 hover:underline">
                        {a.user?.phone}
                      </a>
                    </p>
                    <p className="text-slate-500">Time: {new Date(a.createdAt).toLocaleString()}</p>
                    <p className="text-slate-500">
                      Location:{' '}
                      {hasLocation ? (
                        <a
                          href={`https://www.google.com/maps?q=${a.location.lat},${a.location.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-amber-700 hover:underline"
                        >
                          Open in Google Maps
                          {a.location.accuracy ? ` (±${Math.round(a.location.accuracy)} m)` : ''}
                        </a>
                      ) : (
                        <span>Not shared{a.user?.address ? ` · Address: ${a.user.address}` : ''}</span>
                      )}
                    </p>
                    {a.booking && (
                      <p className="text-slate-500">
                        Booking: {a.booking.category} · {a.booking.scheduledDate} ({a.booking.timeSlot}) ·{' '}
                        {a.booking.address}
                        {otherParty && (
                          <>
                            {' '}
                            · {a.role === 'household' ? 'Worker' : 'Household'}: {otherParty.name} (
                            <a href={`tel:${otherParty.phone}`} className="text-amber-700 hover:underline">
                              {otherParty.phone}
                            </a>
                            )
                          </>
                        )}
                      </p>
                    )}
                    {a.message && <p className="text-slate-700">Message: “{a.message}”</p>}
                  </div>

                  <div className="flex sm:flex-col gap-2 items-end">
                    {a.status === 'Active' && (
                      <button
                        onClick={() => handleSosStatus(a._id, 'Acknowledged')}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Acknowledge
                      </button>
                    )}
                    {a.status !== 'Resolved' && (
                      <button
                        onClick={() => handleSosStatus(a._id, 'Resolved')}
                        className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Service Categories Manager */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="text-lg font-bold text-slate-800">Service Categories</h2>
          <span className="text-xs text-slate-500">{categories.length} categories · live everywhere</span>
        </div>
        <form onSubmit={handleAddCategory} className="flex gap-3 mb-3 max-w-md">
          <input
            type="text"
            maxLength={40}
            placeholder="e.g., Electrician, Plumber, Cleaner"
            value={newCategory}
            onChange={(e) => {
              setNewCategory(e.target.value);
              if (categoryMsg) setCategoryMsg(null);
            }}
            className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={savingCategory}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer disabled:opacity-50"
          >
            {savingCategory ? 'Adding...' : 'Add'}
          </button>
        </form>

        {categoryMsg && (
          <div
            className={`text-sm p-2.5 rounded-lg mb-3 border max-w-md ${
              categoryMsg.type === 'success'
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-red-50 text-red-600 border-red-200'
            }`}
          >
            {categoryMsg.text}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span
              key={cat._id}
              title={`${cat.workerCount || 0} worker(s) in this category`}
              className="inline-flex items-center gap-2 bg-slate-100 text-slate-800 text-sm px-3 py-1 rounded-full"
            >
              {cat.name}
              {cat.workerCount > 0 && (
                <span className="text-[11px] font-semibold text-slate-500">({cat.workerCount})</span>
              )}
              <button
                onClick={() => handleDeleteCategory(cat)}
                title={`Delete ${cat.name}`}
                className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Worker Verification Table */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Worker Verification Queue</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <input
            type="text"
            placeholder="Search name, area or category..."
            value={workerFilters.q}
            onChange={(e) => setWorkerFilters({ ...workerFilters, q: e.target.value })}
            className={filterInputClass}
          />
          <select
            value={workerFilters.category}
            onChange={(e) => setWorkerFilters({ ...workerFilters, category: e.target.value })}
            className={filterSelectClass}
          >
            <option value="">All Categories</option>
            {workerCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={workerFilters.status}
            onChange={(e) => setWorkerFilters({ ...workerFilters, status: e.target.value })}
            className={filterSelectClass}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Verified">Verified</option>
          </select>
        </div>
        <FilterSummary
          shown={filteredWorkers.length}
          total={workers.length}
          active={Object.values(workerFilters).some(Boolean)}
          onClear={() => setWorkerFilters({ q: '', category: '', status: '' })}
        />

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2">Worker</th>
              <th className="pb-2">Category</th>
              <th className="pb-2">Area</th>
              <th className="pb-2">Rate</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredWorkers.length === 0 && (
              <tr>
                <td colSpan="6" className="py-6 text-center text-slate-500">
                  No workers match these filters.
                </td>
              </tr>
            )}
            {filteredWorkers.map((w) => (
              <tr key={w._id}>
                <td className="py-3 font-medium text-slate-800">{w.user?.name}</td>
                <td className="py-3">{w.category}</td>
                <td className="py-3">{w.serviceArea}</td>
                <td className="py-3">₹{w.hourlyRate}</td>
                <td className="py-3">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      w.isVerified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {w.isVerified ? 'Verified' : 'Pending'}
                  </span>
                </td>
                <td className="py-3 text-right">
                  {!w.isVerified ? (
                    <button
                      onClick={() => handleVerifyWorker(w._id, true)}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Approve
                    </button>
                  ) : (
                    <button
                      onClick={() => handleVerifyWorker(w._id, false)}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bookings & Demo Payments */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Bookings & Payments</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">No bookings yet.</p>
        ) : (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
            <input
              type="text"
              placeholder="Search household, worker, date..."
              value={bookingFilters.q}
              onChange={(e) => setBookingFilters({ ...bookingFilters, q: e.target.value })}
              className={filterInputClass}
            />
            <select
              value={bookingFilters.service}
              onChange={(e) => setBookingFilters({ ...bookingFilters, service: e.target.value })}
              className={filterSelectClass}
            >
              <option value="">All Services</option>
              {bookingServices.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={bookingFilters.status}
              onChange={(e) => setBookingFilters({ ...bookingFilters, status: e.target.value })}
              className={filterSelectClass}
            >
              <option value="">All Booking Statuses</option>
              {['Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={bookingFilters.payment}
              onChange={(e) => setBookingFilters({ ...bookingFilters, payment: e.target.value })}
              className={filterSelectClass}
            >
              <option value="">All Payment Statuses</option>
              {['Unpaid', 'Advance Paid', 'Fully Paid', 'Refunded'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <FilterSummary
            shown={filteredBookings.length}
            total={bookings.length}
            active={Object.values(bookingFilters).some(Boolean)}
            onClear={() => setBookingFilters({ q: '', service: '', status: '', payment: '' })}
          />
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2">Household</th>
                <th className="pb-2">Worker</th>
                <th className="pb-2">Service</th>
                <th className="pb-2">Date</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Payment</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-6 text-center text-slate-500">
                    No bookings match these filters.
                  </td>
                </tr>
              )}
              {filteredBookings.map((b) => (
                <tr key={b._id}>
                  <td className="py-3 font-medium text-slate-800">
                    {b.household?.name}
                    {b.household?.householdType && (
                      <span className="block text-xs font-normal text-slate-500">
                        {b.household.householdType}
                      </span>
                    )}
                  </td>
                  <td className="py-3">{b.worker?.name}</td>
                  <td className="py-3">{b.category}</td>
                  <td className="py-3">{b.scheduledDate}</td>
                  <td className="py-3">{b.status}</td>
                  <td className="py-3">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        paymentStatusColors[b.paymentStatus] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.paymentStatus || 'Unpaid'}
                    </span>
                  </td>
                  <td className="py-3 text-right">₹{b.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </>
        )}
      </div>

      {/* User Management Table */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Registered Users</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <input
            type="text"
            placeholder="Search name, email or phone..."
            value={userFilters.q}
            onChange={(e) => setUserFilters({ ...userFilters, q: e.target.value })}
            className={filterInputClass}
          />
          <select
            value={userFilters.role}
            onChange={(e) => setUserFilters({ ...userFilters, role: e.target.value })}
            className={filterSelectClass}
          >
            <option value="">All Roles</option>
            <option value="household">Household</option>
            <option value="worker">Worker</option>
          </select>
          <select
            value={userFilters.status}
            onChange={(e) => setUserFilters({ ...userFilters, status: e.target.value })}
            className={filterSelectClass}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>
        <FilterSummary
          shown={filteredUsers.length}
          total={users.length}
          active={Object.values(userFilters).some(Boolean)}
          onClear={() => setUserFilters({ q: '', role: '', status: '' })}
        />

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2">Name</th>
              <th className="pb-2">Email</th>
              <th className="pb-2">Role</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="5" className="py-6 text-center text-slate-500">
                  No users match these filters.
                </td>
              </tr>
            )}
            {filteredUsers.map((u) => (
              <tr key={u._id}>
                <td className="py-3 font-medium text-slate-800">{u.name}</td>
                <td className="py-3">{u.email}</td>
                <td className="py-3 capitalize">{u.role}</td>
                <td className="py-3">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {u.isBlocked ? 'Blocked' : 'Active'}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => handleToggleBlock(u._id)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer ${
                      u.isBlocked
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
                    }`}
                  >
                    {u.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;