import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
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
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events`);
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
        ? `${import.meta.env.VITE_API_BASE_URL}/api/leaderboard`
        : `${import.meta.env.VITE_API_BASE_URL}/api/leaderboard?event_id=${selectedEvent}`;
        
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
    <div className="dashboard-container">
      <header className="dashboard-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1rem' }}>
        <h1>Leaderboard</h1>
        
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button 
            className={eventId === 'overall' ? 'primary-btn' : 'secondary-btn'}
            onClick={() => setSearchParams({})}
          >
            Overall Ranking
          </button>
          {events.map(ev => (
            <button 
              key={ev.id}
              className={eventId === ev.id ? 'primary-btn' : 'secondary-btn'}
              onClick={() => setSearchParams({ event_id: ev.id })}
            >
              {ev.title}
            </button>
          ))}
        </div>
      </header>

      <div className="card">
        {loading ? (
          <p>Loading leaderboard...</p>
        ) : leaderboard.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center' }}>No results published yet.</p>
        ) : (
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <th style={{ padding: '1rem', width: '100px' }}>Rank</th>
                <th>Participant / Team</th>
                <th style={{ textAlign: 'right', paddingRight: '1rem' }}>Points</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row, index) => (
                <tr key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem', fontWeight: 'bold', color: index === 0 ? '#fbbf24' : index === 1 ? '#cbd5e1' : index === 2 ? '#b45309' : 'white' }}>
                    #{row.position || (index + 1)}
                  </td>
                  <td style={{ fontSize: '1.1rem' }}>{row.participant}</td>
                  <td style={{ textAlign: 'right', paddingRight: '1rem', fontWeight: 'bold', color: '#4ade80' }}>
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
