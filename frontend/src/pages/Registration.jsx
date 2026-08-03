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

  if (loading) return <div style={{ padding: '2rem' }}>Loading event details...</div>;
  if (!event) return <div style={{ padding: '2rem' }}>{error}</div>;

  return (
    <div className="dashboard-content" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="dashboard-header">
        <div>
          <h1>Register for {event.title}</h1>
          <p>📍 {event.venue} | 🕒 {new Date(event.start_time).toLocaleString()}</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>Back</button>
      </div>

      <div className="panel" style={{ height: 'auto' }}>
        {error && <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>{error}</div>}
        
        {ticketQR ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: '#4ade80', marginBottom: '1rem' }}>Registration Successful!</h3>
            <p style={{ color: 'var(--color-text-muted)' }}>Save this Ticket QR for Check-in:</p>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', display: 'inline-block', borderRadius: '12px', margin: '1.5rem 0', border: '1px solid var(--color-border)' }}>
              <img src={ticketQR} alt="Ticket QR" style={{ borderRadius: '8px', width: '200px', height: '200px' }} />
            </div>
            <br/>
            <button className="primary-btn" onClick={() => navigate('/my-tickets')}>View My Tickets</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Your Name (Leader)</label>
                <input type="text" value={profile?.full_name || ''} disabled 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.4)', color: 'var(--color-text-muted)' }}/>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Your USN</label>
                <input type="text" value={profile?.usn || ''} disabled 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.4)', color: 'var(--color-text-muted)' }}/>
              </div>
            </div>
            
            {event.is_team_event && (
              <>
                <hr style={{ borderColor: 'var(--color-border)', margin: '1rem 0' }} />
                <h3 style={{ margin: 0 }}>Team Details</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label>Team Name</label>
                  <input type="text" value={teamName} onChange={e=>setTeamName(e.target.value)} required 
                    style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                </div>
                
                {members.map((m, i) => (
                  <div key={i} style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--color-secondary)' }}>Team Member {i + 2}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                      <input placeholder="Name" value={m.name} onChange={e=>updateMember(i, 'name', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                      <input placeholder="USN" value={m.usn} onChange={e=>updateMember(i, 'usn', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                      <input placeholder="Phone" value={m.phone} onChange={e=>updateMember(i, 'phone', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                    </div>
                  </div>
                ))}
              </>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
              <button type="submit" className="btn-primary" disabled={registering}>
                {registering ? 'Registering...' : 'Confirm Registration'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
