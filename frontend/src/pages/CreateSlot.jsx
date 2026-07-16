import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatLocalToUTC } from '../utils/timezone';

const CreateSlot = () => {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const utcStart = formatLocalToUTC(startTime);
      const utcEnd = formatLocalToUTC(endTime);

      const res = await api.post('/slots', {
        startTime: utcStart,
        endTime: utcEnd,
      });

      if (res.data.success) {
        setSuccess('Slot created successfully!');
        setStartTime('');
        setEndTime('');
        setTimeout(() => {
          navigate('/my-slots');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create slot');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-slot" style={{ maxWidth: '600px', margin: '2rem auto' }}>
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">Create Appointment Slot</h1>
          <p className="page-subtitle">Add a new time slot that clients can book.</p>
        </div>
      </div>

      <div className="card">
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

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Start Date & Time (Your Local Time)</label>
            <input
              type="datetime-local"
              className="form-control"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">End Date & Time (Your Local Time)</label>
            <input
              type="datetime-local"
              className="form-control"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Slot'}
            </button>
            <Link to="/provider-dashboard" className="btn btn-secondary" style={{ flex: 1, textAlign: 'center', lineHeight: '2.2rem' }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSlot;
