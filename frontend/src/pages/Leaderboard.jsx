import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Trophy, Award } from 'lucide-react';
import './Dashboard.css';

export const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [events, setEvents] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);

  const eventId = searchParams.get('event_id') || 'overall';

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchLeaderboard(eventId);
  }, [eventId]);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events`);
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLeaderboard = async (selectedEvent) => {
    setLoading(true);
    try {
      const url = selectedEvent === 'overall' 
        ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/leaderboard`
        : `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/leaderboard?event_id=${selectedEvent}`;
        
      const res = await fetch(url);
      const data = await res.json();
      setLeaderboard(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="dashboard-page">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Leaderboard</h1>
            <p>Live standings and awarded points across events</p>
          </div>
        </div>

        {/* EVENT FILTER BUTTONS */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button 
            className={eventId === 'overall' ? 'primary-btn' : 'secondary-btn'}
            onClick={() => setSearchParams({})}
          >
            <Trophy size={16} /> Overall Ranking
          </button>
          {events.map(ev => (
            <button 
              key={ev.id}
              className={eventId === ev.id ? 'primary-btn' : 'secondary-btn'}
              onClick={() => setSearchParams({ event_id: ev.id })}
            >
              <Award size={16} /> {ev.title}
            </button>
          ))}
        </div>

        <div className="card-panel">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading leaderboard...</div>
          ) : leaderboard.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              <Trophy size={48} style={{ margin: '0 auto 1rem auto', color: '#4f46e5' }} />
              <p>No results published yet.</p>
            </div>
          ) : (
            <table className="bookings-table">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>Rank</th>
                  <th>Participant / Team</th>
                  <th style={{ textAlign: 'right' }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, index) => (
                  <tr key={index}>
                    <td style={{ 
                      fontWeight: 'bold', 
                      fontSize: '1rem',
                      color: index === 0 ? '#d97706' : index === 1 ? '#64748b' : index === 2 ? '#b45309' : '#94a3b8' 
                    }}>
                      #{row.position || (index + 1)}
                    </td>
                    <td className="booking-title" style={{ fontSize: '1rem', color: '#0f172a' }}>
                      {row.participant}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#16a34a', fontSize: '1.05rem' }}>
                      {row.points || row.total_points || 0} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
};
