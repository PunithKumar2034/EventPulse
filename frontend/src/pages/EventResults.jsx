import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { Award, ArrowLeft, Save } from 'lucide-react';
import './Dashboard.css';

export const EventResults = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsData, setResultsData] = useState({});

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const eventRes = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events/${id}`);
      const eventData = await eventRes.json();
      setEvent(eventData);

      const regRes = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events/${id}/registrations`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      const regData = await regRes.json();
      setRegistrations(regData);

      const initialStates = {};
      regData.forEach(reg => {
        const existingResult = reg.results?.[0];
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

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) throw new Error("Failed to save result");
      alert("Result saved!");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <Layout>
      <div className="dashboard-page">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Results: {event?.title || 'Event Results'}</h1>
            <p>Publish position winners and award leaderboard points</p>
          </div>
          <div className="hero-actions">
            <button className="secondary-btn" onClick={() => navigate('/admin')}>
              <ArrowLeft size={16} /> Back to Admin
            </button>
          </div>
        </div>

        <div className="card-panel">
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading registrations...</div>
          ) : registrations.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              <Award size={48} style={{ margin: '0 auto 1rem auto', color: '#4f46e5' }} />
              <p>No registered participants found for this event.</p>
            </div>
          ) : (
            <table className="bookings-table">
              <thead>
                <tr>
                  <th>Participant / Team</th>
                  <th>Status</th>
                  <th>Position</th>
                  <th>Points</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map(reg => (
                  <tr key={reg.id}>
                    <td className="booking-title" style={{ color: '#0f172a' }}>{reg.team_name || reg.profiles?.full_name}</td>
                    <td>
                      {reg.checked_in ? (
                        <span className="status-pill confirmed">Checked In</span>
                      ) : (
                        <span style={{ color: '#d97706', fontSize: '0.82rem', background: '#fef3c7', padding: '0.2rem 0.6rem', borderRadius: '9999px', fontWeight: 600 }}>No Show</span>
                      )}
                    </td>
                    <td>
                      <input 
                        type="number" 
                        value={resultsData[reg.id]?.position} 
                        onChange={e => handleResultChange(reg.id, 'position', e.target.value)}
                        style={{ width: '70px', padding: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '6px' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="number" 
                        value={resultsData[reg.id]?.points_awarded} 
                        onChange={e => handleResultChange(reg.id, 'points_awarded', e.target.value)}
                        style={{ width: '85px', padding: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '6px' }}
                      />
                    </td>
                    <td>
                      <button className="primary-btn" style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }} onClick={() => submitResult(reg.id)}>
                        <Save size={14} /> Save
                      </button>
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
