import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import './Auth.css'; // Reuse auth form styling for consistency

export const Registration = () => {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [event, setEvent] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState(null);
  const [ticketQR, setTicketQR] = useState(null);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    try {
      const { data, error } = await supabase.from('events').select('*').eq('id', id).single();
      if (error) throw error;
      setEvent(data);
      if (data.is_team_event) {
        // Initialize members array (minus 1 for the leader)
        const emptyMembers = Array.from({ length: data.max_team_size - 1 }, () => ({ name: '', usn: '', phone: '' }));
        setMembers(emptyMembers);
      }
    } catch (err) {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  };

  const updateMember = (index, field, value) => {
    const newMembers = [...members];
    newMembers[index][field] = value;
    setMembers(newMembers);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setRegistering(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const payload = {
        team_name: teamName,
        members: members.filter(m => m.name.trim() !== '') // only include filled members
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events/${id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Registration failed");
      }
      
      const data = await response.json();
      setTicketQR(data.qr_code);
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <div>Loading event details...</div>;
  if (!event) return <div>{error}</div>;

  return (
    <div className="auth-container" style={{ padding: '2rem 0' }}>
      <div className="auth-card" style={{ maxWidth: '600px' }}>
        <h2 className="auth-title">Register for {event.title}</h2>
        <p className="auth-subtitle">📍 {event.venue} | 🕒 {new Date(event.start_time).toLocaleString()}</p>
        
        {error && <div className="auth-error">{error}</div>}
        
        {ticketQR ? (
          <div style={{ textAlign: 'center' }}>
            <h3 style={{ color: '#4ade80' }}>Registration Successful!</h3>
            <p>Save this Ticket QR for Check-in:</p>
            <img src={ticketQR} alt="Ticket QR" style={{ border: '4px solid white', borderRadius: '12px', marginTop: '1rem' }} />
            <br/><br/>
            <button className="auth-button" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Your Name (Leader)</label>
              <input type="text" value={profile?.full_name || ''} disabled />
            </div>
            <div className="form-group">
              <label>Your USN</label>
              <input type="text" value={profile?.usn || ''} disabled />
            </div>
            
            {event.is_team_event && (
              <>
                <hr style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '1rem 0' }} />
                <h3>Team Details</h3>
                <div className="form-group">
                  <label>Team Name</label>
                  <input type="text" value={teamName} onChange={e=>setTeamName(e.target.value)} required />
                </div>
                
                {members.map((m, i) => (
                  <div key={i} style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', marginBottom: '1rem' }}>
                    <h4>Team Member {i + 2}</h4>
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <input placeholder="Name" value={m.name} onChange={e=>updateMember(i, 'name', e.target.value)} />
                    </div>
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <input placeholder="USN" value={m.usn} onChange={e=>updateMember(i, 'usn', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <input placeholder="Phone" value={m.phone} onChange={e=>updateMember(i, 'phone', e.target.value)} />
                    </div>
                  </div>
                ))}
              </>
            )}
            
            <button type="submit" className="auth-button" disabled={registering}>
              {registering ? 'Registering...' : 'Confirm Registration'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
