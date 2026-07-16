import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ProviderDashboard from './pages/ProviderDashboard';
import CreateSlot from './pages/CreateSlot';
import MySlots from './pages/MySlots';
import AvailableSlots from './pages/AvailableSlots';
import MyBookings from './pages/MyBookings';

const HomeRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return user.role === 'provider' ? (
    <Navigate to="/provider-dashboard" replace />
  ) : (
    <Navigate to="/available-slots" replace />
  );
};

function AppContent() {
  return (
    <Router>
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Provider Routes */}
          <Route
            path="/provider-dashboard"
            element={
              <ProtectedRoute allowedRoles={['provider']}>
                <ProviderDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-slot"
            element={
              <ProtectedRoute allowedRoles={['provider']}>
                <CreateSlot />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-slots"
            element={
              <ProtectedRoute allowedRoles={['provider']}>
                <MySlots />
              </ProtectedRoute>
            }
          />

          {/* Protected User Routes */}
          <Route
            path="/available-slots"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <AvailableSlots />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <MyBookings />
              </ProtectedRoute>
            }
          />

          {/* Fallback Redirect */}
          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
