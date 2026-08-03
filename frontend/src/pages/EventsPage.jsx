import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from '../components/Layout';
import { 
  Calendar, 
  Ticket, 
  MapPin, 
  Clock, 
  Search, 
  Sparkles, 
  ArrowRight
} from 'lucide-react';
import './Dashboard.css';

export const EventsPage = () => {
  const { user, profile } = useAuth();
  const [events, setEvents] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    } finally {
      setLoading(false);
    }
  };

  const userName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Student';

  // Filter logic
  const filteredEvents = events.filter(evt => {
    const matchesSearch = evt.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (evt.venue && evt.venue.toLowerCase().includes(searchQuery.toLowerCase()));
    if (filterType === 'competition') return matchesSearch && evt.event_type === 'competition';
    if (filterType === 'scheduled') return matchesSearch && evt.event_type === 'scheduled';
    if (filterType === 'team') return matchesSearch && evt.is_team_event;
    return matchesSearch;
  });

  return (
    <Layout>
      <div className="dashboard-page">
        {/* HERO TITLE & FILTER */}
        <div className="card-panel" style={{ 
          background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)', 
          border: '1px solid #c7d2fe',
          padding: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#ffffff', color: '#4f46e5', padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.75rem', border: '1px solid #c7d2fe' }}>
              <Sparkles size={14} /> Campus Event Catalog
            </div>
            <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem', color: '#0f172a' }}>All Campus Events</h1>
            <p style={{ margin: 0, color: '#475569', fontSize: '0.95rem', maxWidth: '550px' }}>
              Explore upcoming symposia, competitions, and workshops. Register to receive your ticket QR code.
            </p>
          </div>
          {profile?.role !== 'admin' && (
            <button className="primary-btn" onClick={() => navigate('/my-tickets')} style={{ padding: '0.85rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Ticket size={18} /> My Tickets <ArrowRight size={16} />
            </button>
          )}
        </div>

        {/* SEARCH & CATEGORY FILTER TABS */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button 
              className={filterType === 'all' ? 'primary-btn' : 'secondary-btn'} 
              onClick={() => setFilterType('all')}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              All Events
            </button>
            <button 
              className={filterType === 'competition' ? 'primary-btn' : 'secondary-btn'} 
              onClick={() => setFilterType('competition')}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              🏆 Competitions
            </button>
            <button 
              className={filterType === 'scheduled' ? 'primary-btn' : 'secondary-btn'} 
              onClick={() => setFilterType('scheduled')}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              📅 Symposia & Talks
            </button>
            <button 
              className={filterType === 'team' ? 'primary-btn' : 'secondary-btn'} 
              onClick={() => setFilterType('team')}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
            >
              👥 Team Events
            </button>
          </div>

          <div style={{ position: 'relative', width: '260px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input 
              type="text" 
              placeholder="Filter events..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 0.85rem 0.5rem 2.2rem', background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '10px', fontSize: '0.85rem' }}
            />
          </div>
        </div>

        {/* EVENTS CATALOG GRID */}
        <div>
          {loading ? (
            <div style={{ color: '#64748b', textAlign: 'center', padding: '3rem' }}>Loading events...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="card-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#64748b' }}>
              <Calendar size={48} style={{ margin: '0 auto 1rem auto', color: '#4f46e5' }} />
              <h3>No events found</h3>
              <p>Check back later or change your filter selection.</p>
            </div>
          ) : (
            <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredEvents.map(evt => (
                <div key={evt.id} className="card-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transition: 'transform 0.2s', background: '#ffffff' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <span className={`status-pill ${evt.is_team_event ? 'upcoming' : 'confirmed'}`}>
                        {evt.is_team_event ? `👥 Team (Up to ${evt.max_team_size})` : '👤 Solo Event'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'capitalize', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '6px' }}>
                        {evt.event_type || 'scheduled'}
                      </span>
                    </div>

                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#0f172a', fontSize: '1.2rem' }}>{evt.title}</h3>
                    <p style={{ color: '#475569', fontSize: '0.88rem', margin: '0 0 1rem 0', lineHeight: 1.5 }}>
                      {evt.description || 'Join us for this exciting campus event! Registration open.'}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#64748b', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <MapPin size={14} style={{ color: '#4f46e5' }} /> {evt.venue || 'Main Auditorium'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Clock size={14} style={{ color: '#4f46e5' }} /> {new Date(evt.start_time).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <button 
                    className="primary-btn" 
                    onClick={() => navigate(`/events/${evt.id}/register`)}
                    style={{ width: '100%', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    Register Now <ArrowRight size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};
