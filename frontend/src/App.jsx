import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Navbar from './components/common/Navbar';
import SosButton from './components/common/SosButton';
import Assistant from './components/assistant/Assistant';

import Home from './pages/public/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import BrowseWorkers from './pages/household/BrowseWorkers';
import MyBookings from './pages/household/MyBookings';
import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerProfile from './pages/worker/WorkerProfile';
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-100 text-slate-900">
          <Navbar />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Household Routes */}
            <Route
              path="/household/browse"
              element={
                <ProtectedRoute allowedRoles={['household']}>
                  <BrowseWorkers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/household/bookings"
              element={
                <ProtectedRoute allowedRoles={['household']}>
                  <MyBookings />
                </ProtectedRoute>
              }
            />

            {/* Worker Routes */}
            <Route
              path="/worker/dashboard"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/profile"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerProfile />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
          <SosButton />
          <Assistant />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;