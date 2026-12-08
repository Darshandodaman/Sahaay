import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Wrench, LogOut } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-slate-900 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-amber-400">
          <Wrench className="w-6 h-6" />
          <span>Sahaay</span>
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
          {!user ? (
            <>
              <Link to="/login" className="hover:text-amber-400 transition">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-4 py-2 rounded-lg transition"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              {user.role === 'household' && (
                <>
                  <Link to="/household/browse" className="hover:text-amber-400 transition">
                    Find Workers
                  </Link>
                  <Link to="/household/bookings" className="hover:text-amber-400 transition">
                    My Bookings
                  </Link>
                </>
              )}

              {user.role === 'worker' && (
                <>
                  <Link to="/worker/dashboard" className="hover:text-amber-400 transition">
                    Job Requests
                  </Link>
                  <Link to="/worker/profile" className="hover:text-amber-400 transition">
                    My Profile
                  </Link>
                </>
              )}

              {user.role === 'admin' && (
                <Link to="/admin/dashboard" className="hover:text-amber-400 transition">
                  Admin Panel
                </Link>
              )}

              <span className="text-slate-400 hidden sm:inline">
                Hi, {user.name} ({user.role})
              </span>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1 bg-slate-800 hover:bg-red-600 px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;