import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <span className="logo-icon">📅</span>
          <span className="logo-text">ChronosFlow</span>
        </Link>
        <div className="nav-links">
          {user ? (
            <>
              {user.role === 'provider' ? (
                <>
                  <Link to="/provider-dashboard" className={`nav-link ${isActive('/provider-dashboard')}`}>Dashboard</Link>
                  <Link to="/create-slot" className={`nav-link ${isActive('/create-slot')}`}>Create Slot</Link>
                  <Link to="/my-slots" className={`nav-link ${isActive('/my-slots')}`}>My Slots</Link>
                </>
              ) : (
                <>
                  <Link to="/available-slots" className={`nav-link ${isActive('/available-slots')}`}>Available Slots</Link>
                  <Link to="/my-bookings" className={`nav-link ${isActive('/my-bookings')}`}>My Bookings</Link>
                </>
              )}
              <div className="user-profile">
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  <span className="user-tz">{user.timezone}</span>
                </div>
                <span className={`user-badge ${user.role}`}>{user.role}</span>
              </div>
              <button onClick={handleLogout} className="btn-logout">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`nav-link ${isActive('/login')}`}>Login</Link>
              <Link to="/register" className="nav-btn-register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
