import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatUTCtoLocal } from '../utils/timezone';

const AvailableSlots = () => {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Filters
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 6;

  // Fetch unique providers list by getting first page with a high limit
  const fetchProviders = async () => {
    try {
      const res = await api.get('/slots?limit=100');
      if (res.data.success) {
        const unique = [];
        const seen = new Set();
        res.data.data.forEach((slot) => {
          if (slot.provider && !seen.has(slot.provider._id)) {
            seen.add(slot.provider._id);
            unique.push(slot.provider);
          }
        });
        setProviders(unique);
      }
    } catch (err) {
      console.error('Error fetching providers:', err);
    }
  };

  const fetchSlots = async () => {
    setLoading(true);
    setError('');
    try {
      let query = `/slots?page=${page}&limit=${limit}`;
      if (selectedProvider) query += `&provider=${selectedProvider}`;
      if (selectedDate) query += `&date=${selectedDate}`;

      const res = await api.get(query);
      if (res.data.success) {
        setSlots(res.data.data);
        setTotalPages(res.data.pagination.pages);
      }
    } catch (err) {
      setError('Failed to fetch available slots');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  useEffect(() => {
    fetchSlots();
  }, [page, selectedProvider, selectedDate]);

  const handleBook = async (slotId) => {
    if (!window.confirm('Are you sure you want to book this slot?')) return;
    setBookingLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/bookings', { slotId });
      if (res.data.success) {
        setSuccess('Appointment booked successfully! Check "My Bookings" page.');
        fetchSlots(); // refresh list
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book slot');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="available-slots">
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Slots</h1>
          <p className="page-subtitle">Find and book appointments with providers.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>⚠️</span> {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success">
          <span>✅</span> {success}
        </div>
      )}

      <div className="filter-panel">
        <div className="filter-item">
          <label className="form-label">Filter by Provider</label>
          <select
            className="form-control"
            value={selectedProvider}
            onChange={(e) => {
              setSelectedProvider(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Providers</option>
            {providers.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label">Filter by Date</label>
          <input
            type="date"
            className="form-control"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <button
          className="btn btn-secondary btn-sm"
          style={{ height: '2.5rem' }}
          onClick={() => {
            setSelectedProvider('');
            setSelectedDate('');
            setPage(1);
          }}
        >
          Reset Filters
        </button>
      </div>

      {loading ? (
        <div className="loader-container">
          <div className="loader"></div>
        </div>
      ) : slots.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🔍</span>
          <p>No available slots match your search criteria.</p>
        </div>
      ) : (
        <>
          <div className="slots-grid">
            {slots.map((slot) => (
              <div key={slot._id} className="slot-card">
                <div className="slot-time-info">
                  <span className="status-badge available">Available</span>
                  <div className="slot-date" style={{ marginTop: '0.5rem' }}>
                    {formatUTCtoLocal(slot.startTime, user.timezone).split(',')[0]}
                  </div>
                  <div className="slot-time">
                    <span>🕒</span>
                    {formatUTCtoLocal(slot.startTime, user.timezone).split(',')[1]} - 
                    {formatUTCtoLocal(slot.endTime, user.timezone).split(',')[1]}
                  </div>
                </div>

                <div className="slot-provider">
                  Provider: <span className="slot-provider-name">{slot.provider?.name}</span>
                  <br />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Host Timezone: {slot.provider?.timezone || 'UTC'}
                  </span>
                </div>

                <button
                  onClick={() => handleBook(slot._id)}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={bookingLoading}
                >
                  Book Slot
                </button>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination-container">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span className="page-indicator">
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AvailableSlots;
