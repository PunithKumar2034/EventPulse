import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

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
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Upcoming Events</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="secondary-btn" onClick={() => navigate('/leaderboard')}>Overall Leaderboard</button>
          <button className="secondary-btn" onClick={() => navigate('/my-tickets')}>My Tickets</button>
        </div>
      </header>

      <div className="events-grid">
        {events.map(event => (
          <div key={event.id} className="card event-card">
            <h3>{event.title}</h3>
            <p className="description">{event.description}</p>
            <p className="venue">📍 {event.venue}</p>
            <p className="time">🕒 {new Date(event.start_time).toLocaleString()}</p>
            <div className="tags">
              {event.is_team_event ? <span className="tag team">Team (Up to {event.max_team_size})</span> : <span className="tag solo">Solo</span>}
            </div>
            <div className="card-actions">
              <button className="primary-btn" onClick={() => navigate(`/events/${event.id}/register`)}>
                Register Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
