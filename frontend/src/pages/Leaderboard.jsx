import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Medal, Award, Flame, Filter } from 'lucide-react';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('overall');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchLeaderboard(eventId);
  }, [eventId]);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/events`);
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
        ? `${getApiBaseUrl()}/api/leaderboard`
        : `${getApiBaseUrl()}/api/leaderboard?event_id=${selectedEvent}`;
        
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

      {/* TOP 3 PODIUM CHAMPIONS SHOWCASE */}
      {leaderboard.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {/* 1st Place */}
          {leaderboard[0] && (
            <div className="panel" style={{ textAlign: 'center', background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.25) 0%, rgba(30, 27, 75, 0.4) 100%)', border: '1px solid rgba(234, 179, 8, 0.5)', padding: '1.25rem' }}>
              <span style={{ fontSize: '2.5rem' }}>🥇</span>
              <h3 style={{ margin: '0.25rem 0', color: '#facc15', fontSize: '1.15rem' }}>{leaderboard[0].participant}</h3>
              <span style={{ fontSize: '0.8rem', color: '#fde047', fontWeight: 700 }}>CHAMPION • {leaderboard[0].points} PTS</span>
            </div>
          )}

          {/* 2nd Place */}
          {leaderboard[1] && (
            <div className="panel" style={{ textAlign: 'center', background: 'linear-gradient(135deg, rgba(203, 213, 225, 0.15) 0%, rgba(30, 27, 75, 0.4) 100%)', border: '1px solid rgba(203, 213, 225, 0.4)', padding: '1.25rem' }}>
              <span style={{ fontSize: '2.5rem' }}>🥈</span>
              <h3 style={{ margin: '0.25rem 0', color: '#e2e8f0', fontSize: '1.15rem' }}>{leaderboard[1].participant}</h3>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 700 }}>2ND PLACE • {leaderboard[1].points} PTS</span>
            </div>
          )}

          {/* 3rd Place */}
          {leaderboard[2] && (
            <div className="panel" style={{ textAlign: 'center', background: 'linear-gradient(135deg, rgba(180, 83, 9, 0.2) 0%, rgba(30, 27, 75, 0.4) 100%)', border: '1px solid rgba(180, 83, 9, 0.4)', padding: '1.25rem' }}>
              <span style={{ fontSize: '2.5rem' }}>🥉</span>
              <h3 style={{ margin: '0.25rem 0', color: '#f97316', fontSize: '1.15rem' }}>{leaderboard[2].participant}</h3>
              <span style={{ fontSize: '0.8rem', color: '#fdba74', fontWeight: 700 }}>3RD PLACE • {leaderboard[2].points} PTS</span>
            </div>
          )}
        </div>
      )}

      <div className="panel" style={{ height: 'auto' }}>
        {loading ? (
          <p style={{ color: 'white' }}>Loading leaderboard...</p>
        ) : leaderboard.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>No leaderboard scores published yet.</p>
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
              {leaderboard.map((row, index) => {
                const rank = row.position || (index + 1);
                const medalIcon = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
                return (
                  <tr key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem', fontWeight: 'bold', fontSize: '1.1rem', color: rank === 1 ? '#facc15' : rank === 2 ? '#e2e8f0' : rank === 3 ? '#f97316' : 'white' }}>
                      {medalIcon}
                    </td>
                    <td style={{ fontSize: '1.1rem', fontWeight: rank <= 3 ? 700 : 400, color: rank <= 3 ? '#f3e8ff' : '#cbd5e1' }}>
                      {row.participant}
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: '1rem', fontWeight: 'bold', color: '#4ade80', fontSize: '1.1rem' }}>
                      {row.points} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
