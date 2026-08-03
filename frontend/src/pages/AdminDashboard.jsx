import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import './Dashboard.css';
import './Stats.css';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({ totalEvents: 0, totalRegistrations: 0, checkedInPercentage: 0 });
  const [showCreate, setShowCreate] = useState(false);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [eventType, setEventType] = useState('scheduled');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isTeamEvent, setIsTeamEvent] = useState(false);
  const [maxTeamSize, setMaxTeamSize] = useState(1);
  
  const [loading, setLoading] = useState(false);
  const [generatedQR, setGeneratedQR] = useState(null);

  useEffect(() => {
    fetchEvents();
    fetchStats();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    }
  };

  const fetchStats = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/stats`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          title, description, venue, event_type: eventType,
          start_time: startTime, end_time: endTime,
          is_team_event: isTeamEvent, max_team_size: maxTeamSize,
          points_map: { "1": 100, "2": 70, "3": 50, "participation": 10 } // Default
        })
      });

      if (!response.ok) throw new Error("Failed to create event");
      
      const data = await response.json();
      setGeneratedQR(data.qr_code);
      fetchEvents();
      fetchStats();
      
      // Reset form but keep QR visible
      setTitle(''); setDescription(''); setVenue('');
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendReminder = async (eventId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/notifications/remind/${eventId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      alert(data.message);
    } catch (err) {
      alert(`Error sending reminder: ${err.message}`);
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="secondary-btn" onClick={() => window.location.href='/admin/scanner'}>
            Open Scanner
          </button>
          <button className="primary-btn" onClick={() => {setShowCreate(!showCreate); setGeneratedQR(null);}}>
            {showCreate ? 'Cancel' : 'Create New Event'}
          </button>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Events</h3>
          <p className="stat-value">{stats.totalEvents}</p>
        </div>
        <div className="stat-card">
          <h3>Total Registrations</h3>
          <p className="stat-value">{stats.totalRegistrations}</p>
        </div>
        <div className="stat-card">
          <h3>Checked-in</h3>
          <p className="stat-value">{stats.checkedInPercentage}%</p>
        </div>
      </div>

      {showCreate && (
        <div className="card create-event-card">
          <h2>Create Event</h2>
          {generatedQR ? (
            <div className="qr-success">
              <h3>Event Created Successfully!</h3>
              <p>Scan this QR code to access the registration form:</p>
              <img src={generatedQR} alt="Form Access QR" className="qr-image" />
              <button className="secondary-btn" onClick={() => setGeneratedQR(null)}>Create Another</button>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="create-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Title</label>
                  <input type="text" value={title} onChange={e=>setTitle(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Venue</label>
                  <input type="text" value={venue} onChange={e=>setVenue(e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3}></textarea>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="datetime-local" value={startTime} onChange={e=>setStartTime(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input type="datetime-local" value={endTime} onChange={e=>setEndTime(e.target.value)} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group checkbox-group">
                  <label>
                    <input type="checkbox" checked={isTeamEvent} onChange={e=>setIsTeamEvent(e.target.checked)} />
                    Team Event
                  </label>
                </div>
                {isTeamEvent && (
                  <div className="form-group">
                    <label>Max Team Size</label>
                    <input type="number" min="1" value={maxTeamSize} onChange={e=>setMaxTeamSize(e.target.value)} />
                  </div>
                )}
              </div>
              <button type="submit" className="primary-btn" disabled={loading}>
                {loading ? 'Creating...' : 'Create Event'}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="events-grid" style={{ marginTop: '2rem' }}>
        {events.map(event => (
          <div key={event.id} className="card event-card">
            <h3>{event.title}</h3>
            <p className="venue">{event.venue}</p>
            <p className="time">{new Date(event.start_time).toLocaleString()}</p>
            <div className="card-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="secondary-btn" onClick={() => window.location.href=`/admin/events/${event.id}/results`} style={{ flex: 1 }}>
                  Results
                </button>
                <button className="secondary-btn" onClick={() => window.location.href=`/leaderboard?event_id=${event.id}`} style={{ flex: 1 }}>
                  Leaderboard
                </button>
              </div>
              <button className="primary-btn" onClick={() => handleSendReminder(event.id)}>
                Send Reminder
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
