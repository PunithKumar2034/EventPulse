import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './Dashboard.css';

export const EventResults = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states per registration ID
  const [resultsData, setResultsData] = useState({});

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      // Fetch Event
      const eventRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events/${id}`);
      const eventData = await eventRes.json();
      setEvent(eventData);

      // Fetch Registrations
      const regRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events/${id}/registrations`, {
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

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/results`, {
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

  if (loading) return <div>Loading...</div>;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Results: {event?.title}</h1>
        <button className="secondary-btn" onClick={() => navigate('/admin')}>Back to Admin</button>
      </header>

      <div className="card">
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem' }}>Participant / Team</th>
              <th>Status</th>
              <th>Position</th>
              <th>Points</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map(reg => (
              <tr key={reg.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem' }}>{reg.team_name || reg.profiles?.full_name}</td>
                <td>
                  {reg.checked_in ? <span style={{ color: '#4ade80' }}>Checked In</span> : <span style={{ color: '#fbbf24' }}>No Show</span>}
                </td>
                <td>
                  <input 
                    type="number" 
                    value={resultsData[reg.id]?.position} 
                    onChange={e => handleResultChange(reg.id, 'position', e.target.value)}
                    style={{ width: '60px', padding: '0.25rem', background: 'rgba(0,0,0,0.3)', border: '1px solid gray', color: 'white' }}
                  />
                </td>
                <td>
                  <input 
                    type="number" 
                    value={resultsData[reg.id]?.points_awarded} 
                    onChange={e => handleResultChange(reg.id, 'points_awarded', e.target.value)}
                    style={{ width: '80px', padding: '0.25rem', background: 'rgba(0,0,0,0.3)', border: '1px solid gray', color: 'white' }}
                  />
                </td>
                <td>
                  <button className="primary-btn" style={{ padding: '0.5rem 1rem' }} onClick={() => submitResult(reg.id)}>Save</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
