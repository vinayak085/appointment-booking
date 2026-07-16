import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatUTCtoLocal } from '../utils/timezone';

const MySlots = () => {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchSlots = async () => {
    try {
      const res = await api.get('/slots/provider');
      if (res.data.success) {
        setSlots(res.data.data);
      }
    } catch (err) {
      setError('Failed to load slots');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this slot?')) return;
    setError('');
    setMessage('');
    try {
      const res = await api.delete(`/slots/${id}`);
      if (res.data.success) {
        setMessage('Slot deleted successfully');
        setSlots(slots.filter((s) => s._id !== id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete slot');
    }
  };

  return (
    <div className="my-slots">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Created Slots</h1>
          <p className="page-subtitle">View and manage your availability slots.</p>
        </div>
        <Link to="/create-slot" className="btn btn-primary">➕ Create Slot</Link>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>⚠️</span> {error}
        </div>
      )}
      {message && (
        <div className="alert alert-success">
          <span>✅</span> {message}
        </div>
      )}

      <div className="card">
        {loading ? (
          <div className="loader-container">
            <div className="loader"></div>
          </div>
        ) : slots.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📋</span>
            <p>No slots found.</p>
            <Link to="/create-slot" className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }}>Create Slot</Link>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Start Time ({user.timezone})</th>
                  <th>End Time ({user.timezone})</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot._id}>
                    <td>{formatUTCtoLocal(slot.startTime, user.timezone)}</td>
                    <td>{formatUTCtoLocal(slot.endTime, user.timezone)}</td>
                    <td>
                      <span className={`status-badge ${slot.isBooked ? 'booked' : 'available'}`}>
                        {slot.isBooked ? 'Booked' : 'Available'}
                      </span>
                    </td>
                    <td>
                      {slot.isBooked ? (
                        <button className="btn btn-secondary btn-sm btn-disabled" disabled style={{ opacity: 0.6 }}>
                          Cannot Delete
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDelete(slot._id)}
                          className="btn btn-danger btn-sm"
                        >
                          Delete Slot
                        </button>
                      )}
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

export default MySlots;
