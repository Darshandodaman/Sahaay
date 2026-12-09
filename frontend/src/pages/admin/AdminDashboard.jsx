import { useState, useEffect } from 'react';
import API from '../../api/axios';
import { paymentStatusColors } from '../../utils/payment';

const sosStatusColors = {
  Active: 'bg-red-100 text-red-700',
  Acknowledged: 'bg-yellow-100 text-yellow-800',
  Resolved: 'bg-green-100 text-green-700',
};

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
    // Check for new SOS alerts every 10 seconds
    const timer = setInterval(fetchSosAlerts, 10000);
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
    if (!newCategory.trim()) return;
    try {
      await API.post('/admin/categories', { name: newCategory.trim() });
      setNewCategory('');
      fetchAllAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding category');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await API.delete(`/admin/categories/${id}`);
      fetchAllAdminData();
    } catch (err) {
      alert('Error deleting category');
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
        <h2 className="text-lg font-bold text-slate-800 mb-3">Service Categories</h2>
        <form onSubmit={handleAddCategory} className="flex gap-3 mb-4 max-w-md">
          <input
            type="text"
            placeholder="e.g., Electrician, Plumber, Cleaner"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer"
          >
            Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span
              key={cat._id}
              className="inline-flex items-center gap-2 bg-slate-100 text-slate-800 text-sm px-3 py-1 rounded-full"
            >
              {cat.name}
              <button
                onClick={() => handleDeleteCategory(cat._id)}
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
            {workers.map((w) => (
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
              {bookings.map((b) => (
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
        )}
      </div>

      {/* User Management Table */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Registered Users</h2>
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
            {users.map((u) => (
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