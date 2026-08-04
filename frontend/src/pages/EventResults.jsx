import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const EventResults = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states per registration ID
  const [resultsData, setResultsData] = useState({});

  // Broadcast Winner states
  const [broadcasting, setBroadcasting] = useState(false);
  const [customNote, setCustomNote] = useState('');
  const [broadcastSuccess, setBroadcastSuccess] = useState(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      // Fetch Event
      const eventRes = await fetch(`${getApiBaseUrl()}/api/events/${id}`);
      const eventData = await eventRes.json();
      setEvent(eventData);

      // Fetch Registrations
      const regRes = await fetch(`${getApiBaseUrl()}/api/events/${id}/registrations`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      const regData = await regRes.json();
      setRegistrations(regData);

      // Initialize form states
      const initialStates = {};
      regData.forEach(reg => {
        const existingResult = reg.results?.[0]; // if array
        initialStates[reg.id] = {
          position: existingResult?.position || '',
          points_awarded: existingResult?.points_awarded || 0,
          is_winner: existingResult?.position === 1
        };
      });
      setResultsData(initialStates);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResultChange = (regId, field, value) => {
    setResultsData(prev => ({
      ...prev,
      [regId]: {
        ...prev[regId],
        [field]: value
      }
    }));
  };

  const submitResult = async (regId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const payload = {
        event_id: id,
        registration_id: regId,
        position: parseInt(resultsData[regId].position) || null,
        points_awarded: parseInt(resultsData[regId].points_awarded) || 0,
        is_winner: parseInt(resultsData[regId].position) === 1
      };

      const res = await fetch(`${getApiBaseUrl()}/api/results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) throw new Error("Failed to save result");
      alert("Result saved!");
      fetchData(); // refresh
    } catch (err) {
      alert(err.message);
    }
  };

  const announceWinners = async () => {
    setBroadcasting(true);
    setBroadcastSuccess(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${getApiBaseUrl()}/api/results/announce-winners`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          event_id: id,
          custom_message: customNote
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to broadcast announcement");

      setBroadcastSuccess(data.message);
    } catch (err) {
      alert(err.message);
    } finally {
      setBroadcasting(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem', color: 'white' }}>Loading event results...</div>;

  return (
    <div className="dashboard-content" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="dashboard-header">
        <div>
          <h1 style={{ margin: 0 }}>Results & Scores: {event?.title}</h1>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--color-text-muted)' }}>📍 {event?.venue}</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/admin')}>Back to Admin</button>
      </div>

      {/* WINNER BROADCAST BANNER */}
      <div 
        className="panel" 
        style={{ 
          height: 'auto', 
          marginBottom: '1.5rem', 
          background: 'linear-gradient(135deg, rgba(88, 28, 135, 0.3) 0%, rgba(30, 27, 75, 0.5) 100%)',
          border: '1px solid rgba(168, 85, 247, 0.4)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '1.5rem' }}>📢</span>
          <div>
            <h3 style={{ margin: 0, color: '#f3e8ff' }}>Broadcast Winner Announcement to All Users</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              Publish results to the leaderboard and send an instant notification to all user screens!
            </p>
          </div>
        </div>

        {broadcastSuccess && (
          <div style={{ background: 'rgba(74, 222, 128, 0.15)', color: '#4ade80', border: '1px solid #4ade80', padding: '0.75rem 1rem', borderRadius: '10px', margin: '0.75rem 0', fontWeight: 600 }}>
            ✅ {broadcastSuccess}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
          <input 
            type="text" 
            value={customNote} 
            onChange={e => setCustomNote(e.target.value)} 
            placeholder="Add optional congratulatory message (e.g. Great job everyone!)..."
            style={{ flexGrow: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
          />
          <button 
            className="btn-primary" 
            onClick={announceWinners} 
            disabled={broadcasting}
            style={{ background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)', color: 'white', border: 'none', fontWeight: 700, padding: '0.75rem 1.25rem', borderRadius: '10px', cursor: 'pointer' }}
          >
            {broadcasting ? 'Broadcasting...' : '📢 Broadcast Winners Now'}
          </button>
        </div>
      </div>

      <div className="panel" style={{ height: 'auto' }}>
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Enter Standings & Award Points</h3>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '0.75rem 1rem' }}>Participant / Team</th>
              <th>Status</th>
              <th>Rank Position</th>
              <th>Points Awarded</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map(reg => (
              <tr key={reg.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>{reg.team_name || reg.profiles?.full_name}</td>
                <td>
                  {reg.checked_in ? (
                    <span style={{ color: '#4ade80', fontSize: '0.85rem' }}>✓ Checked In</span>
                  ) : (
                    <span style={{ color: '#fbbf24', fontSize: '0.85rem' }}>No Show</span>
                  )}
                </td>
                <td>
                  <input 
                    type="number" 
                    placeholder="e.g. 1"
                    value={resultsData[reg.id]?.position} 
                    onChange={e => handleResultChange(reg.id, 'position', e.target.value)}
                    style={{ width: '80px', padding: '0.5rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--color-border)', borderRadius: '8px', color: 'white' }}
                  />
                </td>
                <td>
                  <input 
                    type="number" 
                    placeholder="e.g. 100"
                    value={resultsData[reg.id]?.points_awarded} 
                    onChange={e => handleResultChange(reg.id, 'points_awarded', e.target.value)}
                    style={{ width: '90px', padding: '0.5rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--color-border)', borderRadius: '8px', color: 'white' }}
                  />
                </td>
                <td>
                  <button className="primary-btn" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => submitResult(reg.id)}>
                    Save Score
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
