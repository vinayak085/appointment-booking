import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatUTCtoLocal } from '../utils/timezone';

const ProviderDashboard = () => {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSlots = async () => {
    try {
      const res = await api.get('/slots/provider');
      if (res.data.success) {
        setSlots(res.data.data);
      }
    } catch (err) {
      setError('Failed to fetch slots details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const totalSlots = slots.length;
  const bookedSlots = slots.filter((s) => s.isBooked).length;
  const availableSlots = totalSlots - bookedSlots;

  return (
    <div className="provider-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Provider Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user.name}. Manage your appointments here.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/create-slot" className="btn btn-primary">➕ Create New Slot</Link>
          <Link to="/my-slots" className="btn btn-secondary">📋 View All My Slots</Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>⚠️</span> {error}
        </div>
      )}

      <div className="stats-container">
        <div className="stat-card">
          <span className="stat-label">Total Created Slots</span>
          <span className="stat-value">{totalSlots}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Booked Appointments</span>
          <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>{bookedSlots}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Open Slots</span>
          <span className="stat-value" style={{ color: 'var(--success-color)' }}>{availableSlots}</span>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1.25rem' }}>Upcoming Slots (Recent)</h3>
        {loading ? (
          <div className="loader-container">
            <div className="loader"></div>
          </div>
        ) : slots.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📅</span>
            <p>You haven't created any slots yet.</p>
            <Link to="/create-slot" className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }}>Create Your First Slot</Link>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Start Time ({user.timezone})</th>
                  <th>End Time ({user.timezone})</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {slots.slice(0, 5).map((slot) => (
                  <tr key={slot._id}>
                    <td>{formatUTCtoLocal(slot.startTime, user.timezone)}</td>
                    <td>{formatUTCtoLocal(slot.endTime, user.timezone)}</td>
                    <td>
                      <span className={`status-badge ${slot.isBooked ? 'booked' : 'available'}`}>
                        {slot.isBooked ? 'Booked' : 'Available'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderDashboard;
