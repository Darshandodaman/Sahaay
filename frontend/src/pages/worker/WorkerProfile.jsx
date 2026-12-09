import { useState, useEffect } from 'react';
import API from '../../api/axios';
import { CheckCircle, Clock } from 'lucide-react';
import { WORK_TYPES, SKILL_LEVELS } from '../../utils/types';
import useCategories from '../../hooks/useCategories';

const WorkerProfile = () => {
  const [formData, setFormData] = useState({
    category: '',
    bio: '',
    experienceYears: 0,
    hourlyRate: '',
    serviceArea: '',
    workType: 'One-time Visit',
    skillLevel: 'Skilled',
  });
  const { categories } = useCategories(); // live list (new admin categories appear automatically)
  const [isVerified, setIsVerified] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // keep the worker's saved category selectable even if the admin later removed it
  const savedCategoryMissing =
    formData.category &&
    !categories.some((c) => c.name.toLowerCase() === formData.category.trim().toLowerCase());

  useEffect(() => {
    API.get('/workers/me')
      .then(({ data }) => {
        setHasProfile(true);
        setIsVerified(data.isVerified);
        setFormData({
          category: data.category || '',
          bio: data.bio || '',
          experienceYears: data.experienceYears || 0,
          hourlyRate: data.hourlyRate || '',
          serviceArea: data.serviceArea || '',
          workType: data.workType || 'One-time Visit',
          skillLevel: data.skillLevel || 'Skilled',
        });
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const { data } = await API.post('/workers/profile', formData);
      setHasProfile(true);
      setIsVerified(data.isVerified);
      setMsg('Worker profile saved successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Worker Service Profile</h1>
            <p className="text-sm text-slate-500">Set your service details so households can book you</p>
          </div>

          {hasProfile && (
            <span
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
                isVerified
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {isVerified ? (
                <>
                  <CheckCircle className="w-4 h-4" /> Verified
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" /> Pending Admin Approval
                </>
              )}
            </span>
          )}
        </div>

        {msg && <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4 border border-green-200">{msg}</div>}
        {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Primary Service Category</label>
            {categories.length > 0 ? (
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              >
                <option value="">Select a category</option>
                {savedCategoryMissing && <option value={formData.category}>{formData.category}</option>}
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="e.g., Electrician, Plumber, Cleaner"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Base Visiting Rate (₹)</label>
              <input
                type="number"
                required
                min="50"
                placeholder="e.g., 300"
                value={formData.hourlyRate}
                onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work Type</label>
              <select
                value={formData.workType}
                onChange={(e) => setFormData({ ...formData, workType: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              >
                {WORK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Skill Level</label>
              <select
                value={formData.skillLevel}
                onChange={(e) => setFormData({ ...formData, skillLevel: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              >
                {SKILL_LEVELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Service Locality / City</label>
            <input
              type="text"
              required
              placeholder="e.g., Vidyanagar, Hubli"
              value={formData.serviceArea}
              onChange={(e) => setFormData({ ...formData, serviceArea: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Short Bio / Skills</label>
            <textarea
              rows="3"
              placeholder="Describe your tools, expertise, and services..."
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold py-2.5 rounded-lg transition cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      </div>
    </div>
  );
};

export default WorkerProfile;
