import { useState, useEffect } from 'react';
import API from '../../api/axios';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalHouseholds: 0,
    totalWorkers: 0,
    pendingVerifications: 0,
    totalBookings: 0,
  });
  const [workers, setWorkers] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAllAdminData = async () => {
    try {
      const [statsRes, workersRes, usersRes, catRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/workers'),
        API.get('/admin/users'),
        API.get('/admin/categories'),
      ]);
      setStats(statsRes.data);
      setWorkers(workersRes.data);
      setUsers(usersRes.data);
      setCategories(catRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAdminData();
  }, []);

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