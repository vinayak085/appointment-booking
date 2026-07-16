import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatUTCtoLocal } from '../utils/timezone';

const MyBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Rescheduling Modal State
  const [rescheduleBookingId, setRescheduleBookingId] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalPage, setModalPage] = useState(1);
  const [modalTotalPages, setModalTotalPages] = useState(1);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/bookings/me');
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (err) {
      setError('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.delete(`/bookings/${id}`);
      if (res.data.success) {
        setSuccess('Booking cancelled successfully.');
        setBookings(bookings.map((b) => b._id === id ? { ...b, status: 'cancelled', slot: { ...b.slot, isBooked: false } } : b));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const openRescheduleModal = async (bookingId) => {
    setRescheduleBookingId(bookingId);
    setModalPage(1);
    fetchAvailableSlots(1);
  };

  const fetchAvailableSlots = async (page) => {
    setModalLoading(true);
    try {
      const res = await api.get(`/slots?page=${page}&limit=5`);
      if (res.data.success) {
        setAvailableSlots(res.data.data);
        setModalTotalPages(res.data.pagination.pages);
      }
    } catch (err) {
      console.error('Failed to load slots for rescheduling', err);
    } finally {
      setModalLoading(false);
    }
  };

  useEffect(() => {
    if (rescheduleBookingId) {
      fetchAvailableSlots(modalPage);
    }
  }, [modalPage, rescheduleBookingId]);

  const handleReschedule = async (newSlotId) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.put(`/bookings/${rescheduleBookingId}/reschedule`, { newSlotId });
      if (res.data.success) {
        setSuccess('Appointment rescheduled successfully.');
        setRescheduleBookingId(null);
        fetchBookings();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reschedule');
      setRescheduleBookingId(null);
    }
  };

  return (
    <div className="my-bookings">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Bookings</h1>
          <p className="page-subtitle">View and manage your scheduled appointments.</p>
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

      <div className="card">
        {loading ? (
          <div className="loader-container">
            <div className="loader"></div>
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📅</span>
            <p>You have no scheduled bookings.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Date & Time ({user.timezone})</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <span style={{ fontWeight: 600 }}>{booking.provider?.name}</span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {booking.provider?.email}
                      </div>
                    </td>
                    <td>
                      {booking.slot ? (
                        <>
                          <span style={{ fontWeight: 500 }}>
                            {formatUTCtoLocal(booking.slot.startTime, user.timezone).split(',')[0]}
                          </span>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {formatUTCtoLocal(booking.slot.startTime, user.timezone).split(',')[1]} - 
                            {formatUTCtoLocal(booking.slot.endTime, user.timezone).split(',')[1]}
                          </div>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Slot deleted</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${booking.status}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td>
                      {booking.status === 'booked' && booking.slot ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => openRescheduleModal(booking._id)}
                            className="btn btn-secondary btn-sm"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => handleCancel(booking._id)}
                            className="btn btn-danger btn-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No Actions</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleBookingId && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Reschedule Appointment</h3>
              <button className="modal-close" onClick={() => setRescheduleBookingId(null)}>×</button>
            </div>
            
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Select a new available time slot below. Rescheduling will release your current slot and book the new slot immediately.
            </p>

            {modalLoading ? (
              <div className="loader-container">
                <div className="loader"></div>
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <span className="empty-icon">🔍</span>
                <p>No available slots found to reschedule to.</p>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                  {availableSlots.map((slot) => (
                    <div
                      key={slot._id}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--card-border)',
                        borderRadius: 'var(--border-radius-sm)',
                        padding: '1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{slot.provider?.name}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {formatUTCtoLocal(slot.startTime, user.timezone)}
                        </div>
                      </div>
                      <button
                        onClick={() => handleReschedule(slot._id)}
                        className="btn btn-primary btn-sm"
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>

                {modalTotalPages > 1 && (
                  <div className="pagination-container" style={{ margin: '1rem 0 0 0' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setModalPage((p) => Math.max(p - 1, 1))}
                      disabled={modalPage === 1}
                    >
                      Prev
                    </button>
                    <span className="page-indicator">Page {modalPage} of {modalTotalPages}</span>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setModalPage((p) => Math.min(p + 1, modalTotalPages))}
                      disabled={modalPage === modalTotalPages}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;
