import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Clock, Sparkles } from 'lucide-react';

const Home = () => {
  const { user } = useAuth();

  const getDashboardLink = () => {
    if (!user) return '/register';
    if (user.role === 'worker') return '/worker/dashboard';
    if (user.role === 'admin') return '/admin/dashboard';
    return '/household/browse';
  };

  return (
    <div className="bg-slate-50 min-h-[88vh]">
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <span className="inline-block bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
          Connect • Book • Serve
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 mb-4">
          Trusted Local Gig Services at Your Doorstep
        </h1>
        <p className="text-slate-600 max-w-2xl mx-auto text-lg mb-8">
          Sahaay connects households with verified electricians, plumbers, cleaners, and skilled local workers in minutes.
        </p>

        <div className="flex justify-center gap-4">
          <Link
            to={getDashboardLink()}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 py-3 rounded-xl shadow transition"
          >
            {user ? 'Go to My Dashboard' : 'Get Started'}
          </Link>
          {!user && (
            <Link
              to="/login"
              className="bg-white hover:bg-slate-100 text-slate-800 font-semibold px-6 py-3 rounded-xl border border-slate-300 transition"
            >
              Sign In
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 text-left">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <ShieldCheck className="w-8 h-8 text-amber-500 mb-3" />
            <h3 className="font-bold text-slate-800 mb-1">Admin-Verified Workers</h3>
            <p className="text-sm text-slate-600">Every service provider is reviewed and approved before appearing in search results.</p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <Clock className="w-8 h-8 text-amber-500 mb-3" />
            <h3 className="font-bold text-slate-800 mb-1">Flexible Slot Booking</h3>
            <p className="text-sm text-slate-600">Choose your preferred date and time slot and track job status in real time.</p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <Sparkles className="w-8 h-8 text-amber-500 mb-3" />
            <h3 className="font-bold text-slate-800 mb-1">Transparent Pricing</h3>
            <p className="text-sm text-slate-600">View upfront visiting rates and verified customer ratings before booking.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;