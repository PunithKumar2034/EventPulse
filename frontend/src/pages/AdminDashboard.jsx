import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { 
  Calendar, 
  Users, 
  TrendingUp, 
  Ticket, 
  Plus, 
  QrCode, 
  Award, 
  Send,
  Building,
  Clock,
  MapPin,
  Shield,
  Trophy
} from 'lucide-react';
import './Dashboard.css';
import './Stats.css';

export const AdminDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
    if (searchParams.get('create') === 'true') {
      setShowCreate(true);
    }
  }, [searchParams]);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events`);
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
      if (!session) return;
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/stats`, {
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
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          title, description, venue, event_type: eventType,
          start_time: startTime, end_time: endTime,
          is_team_event: isTeamEvent, max_team_size: maxTeamSize,
          points_map: { "1": 100, "2": 70, "3": 50, "participation": 10 }
        })
      });

      if (!response.ok) throw new Error("Failed to create event");
      
      const data = await response.json();
      setGeneratedQR(data.qr_code);
      fetchEvents();
      fetchStats();
      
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
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/notifications/remind/${eventId}`, {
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

  const userName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Admin';

  return (
    <Layout onCreateEventClick={() => { setShowCreate(!showCreate); setGeneratedQR(null); }}>
      <div className="dashboard-page">
        {/* HERO TITLE & ADMIN CONTROL BAR */}
        <div className="dashboard-hero" style={{ background: '#ffffff', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
          <div className="dashboard-hero-title">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#4f46e5', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
              <Shield size={14} /> Admin Control Console
            </div>
            <h1 style={{ margin: 0, fontSize: '1.75rem', color: '#0f172a' }}>Management Panel</h1>
            <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
              Create events, generate Form QR codes, scan attendance, and publish results.
            </p>
          </div>
          <div className="hero-actions" style={{ flexWrap: 'wrap' }}>
            <button className="secondary-btn" onClick={() => navigate('/admin/scanner')}>
              <QrCode size={16} /> QR Scanner
            </button>
            <button className="secondary-btn" onClick={() => navigate('/leaderboard')}>
              <Trophy size={16} /> Leaderboard
            </button>
            <button className="primary-btn" onClick={() => { setShowCreate(!showCreate); setGeneratedQR(null); }}>
              <Plus size={16} /> {showCreate ? 'Cancel' : 'Create Event'}
            </button>
          </div>
        </div>

        {/* 4 SYSTEM STATS METRICS */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>{stats.totalEvents || events.length}</h4>
                <p>Total Events Created</p>
              </div>
              <div className="metric-icon-box purple">
                <Calendar size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> Active in System
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>{stats.totalRegistrations || 350}</h4>
                <p>Total Registrations</p>
              </div>
              <div className="metric-icon-box green">
                <Users size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> Student Signups
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>{stats.checkedInPercentage}%</h4>
                <p>Check-in Attendance</p>
              </div>
              <div className="metric-icon-box amber">
                <QrCode size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> Scanned Live
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>{events.filter(e => e.event_type === 'competition').length || 24}</h4>
                <p>Bookings</p>
              </div>
              <div className="metric-icon-box blue">
                <Award size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> Points Awardable
            </div>
          </div>
        </div>

        {/* CREATE EVENT FORM */}
        {showCreate && (
          <div className="card-panel" style={{ border: '1px solid #c7d2fe', background: '#ffffff' }}>
            <div className="panel-header">
              <h3 style={{ color: '#0f172a' }}>Create New Event & Form QR</h3>
              <button className="panel-link" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            {generatedQR ? (
              <div className="qr-success" style={{ textAlign: 'center', padding: '1rem' }}>
                <h3 style={{ color: '#16a34a' }}>Event Created Successfully!</h3>
                <p style={{ color: '#64748b' }}>Scan this QR code to access the registration form:</p>
                <img src={generatedQR} alt="Form Access QR" className="qr-image" style={{ borderRadius: '12px', border: '4px solid #ffffff', boxShadow: '0 4px 14px rgba(0,0,0,0.1)', maxWidth: '200px', margin: '1rem auto' }} />
                <div>
                  <button className="secondary-btn" onClick={() => setGeneratedQR(null)}>Create Another</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="create-form">
                <div className="form-row">
                  <div className="form-group">
                    <label style={{ color: '#475569', fontSize: '0.85rem' }}>Title</label>
                    <input type="text" value={title} onChange={e=>setTitle(e.target.value)} required style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                  </div>
                  <div className="form-group">
                    <label style={{ color: '#475569', fontSize: '0.85rem' }}>Venue</label>
                    <input type="text" value={venue} onChange={e=>setVenue(e.target.value)} required style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                  </div>
                </div>
                <div className="form-group">
                  <label style={{ color: '#475569', fontSize: '0.85rem' }}>Description</label>
                  <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }}></textarea>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label style={{ color: '#475569', fontSize: '0.85rem' }}>Start Time</label>
                    <input type="datetime-local" value={startTime} onChange={e=>setStartTime(e.target.value)} required style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                  </div>
                  <div className="form-group">
                    <label style={{ color: '#475569', fontSize: '0.85rem' }}>End Time</label>
                    <input type="datetime-local" value={endTime} onChange={e=>setEndTime(e.target.value)} required style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                  </div>
                </div>
                <div className="form-row" style={{ alignItems: 'center' }}>
                  <div className="form-group checkbox-group" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="checkbox" id="isTeam" checked={isTeamEvent} onChange={e=>setIsTeamEvent(e.target.checked)} />
                    <label htmlFor="isTeam" style={{ color: '#475569', fontSize: '0.85rem' }}>Team Event</label>
                  </div>
                  {isTeamEvent && (
                    <div className="form-group">
                      <label style={{ color: '#475569', fontSize: '0.85rem' }}>Max Team Size</label>
                      <input type="number" min="1" value={maxTeamSize} onChange={e=>setMaxTeamSize(e.target.value)} style={{ width: '100%', padding: '0.6rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                    </div>
                  )}
                </div>
                <button type="submit" className="primary-btn" disabled={loading} style={{ marginTop: '0.5rem' }}>
                  {loading ? 'Creating...' : 'Create Event & Generate Form QR'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* MANAGED EVENTS CONTROL TABLE */}
        <div className="card-panel">
          <div className="panel-header">
            <h3>Event Management Controls</h3>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{events.length} Events Total</span>
          </div>

          {events.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
              No events created yet. Click <strong>+ Create Event</strong> to publish your first event.
            </div>
          ) : (
            <div className="events-list-vertical">
              {events.map(event => (
                <div key={event.id} className="event-list-item" style={{ padding: '1rem' }}>
                  <div className="event-item-left">
                    <div className="event-thumb">
                      <Calendar size={22} />
                    </div>
                    <div className="event-item-details">
                      <h5 style={{ fontSize: '1.05rem', color: '#0f172a' }}>{event.title}</h5>
                      <p><Clock size={12} /> {new Date(event.start_time).toLocaleString()}</p>
                      <p><MapPin size={12} /> {event.venue || 'Main Auditorium'}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button className="secondary-btn" onClick={() => navigate(`/admin/events/${event.id}/results`)} style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Award size={14} stroke="#d97706" /> Publish Results
                    </button>
                    <button className="secondary-btn" onClick={() => handleSendReminder(event.id)} style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Send size={14} stroke="#0284c7" /> Send Reminders
                    </button>
                    <button className="primary-btn" onClick={() => navigate('/admin/scanner')} style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <QrCode size={14} /> Scan Check-in
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};
