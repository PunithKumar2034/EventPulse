import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, Clock, Users, User } from 'lucide-react';
import './DashboardViolet.css';

export const UserDashboard = () => {
  const [events, setEvents] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEvents();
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

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <h1>Events</h1>
          <p>Discover and register for upcoming events.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {events.map(event => (
          <div key={event.id} className="panel" style={{ height: 'auto', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
              <div className="stat-icon">
                <CalendarDays size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{event.title}</h3>
            </div>
            
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
              {event.description}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
              <div className="event-list-meta">
                <span><MapPin size={14} /> {event.venue}</span>
              </div>
              <div className="event-list-meta">
                <span><Clock size={14} /> {new Date(event.start_time).toLocaleString()}</span>
              </div>
              <div className="event-list-meta">
                {event.is_team_event ? (
                  <span><Users size={14} /> Team Event (Max: {event.max_team_size})</span>
                ) : (
                  <span><User size={14} /> Solo Event</span>
                )}
              </div>
            </div>

            <button 
              className="btn-primary" 
              style={{ width: '100%', marginTop: 'auto' }}
              onClick={() => navigate(`/events/${event.id}/register`)}
            >
              Register Now
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
