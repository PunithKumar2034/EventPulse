import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { ArrowLeft, CheckCircle2, Calendar, MapPin, Clock } from 'lucide-react';
import './Dashboard.css';

export const Registration = () => {
  const { id } = useParams();
  const { profile } = useAuth();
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
      if (!session) return;

      const payload = {
        team_name: teamName,
        members: members.filter(m => m.name.trim() !== '')
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events/${id}/register`, {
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

  return (
    <Layout>
      <div className="dashboard-page">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Event Registration</h1>
            <p>{event ? event.title : 'Complete your registration'}</p>
          </div>
          <div className="hero-actions">
            <button className="secondary-btn" onClick={() => navigate('/dashboard')}>
              <ArrowLeft size={16} /> Back to Events
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '3rem' }}>Loading event details...</div>
        ) : !event ? (
          <div className="card-panel" style={{ textAlign: 'center', padding: '2rem', color: '#ef4444' }}>{error}</div>
        ) : (
          <div className="card-panel" style={{ maxWidth: '650px', margin: '0 auto', padding: '2rem' }}>
            <h2 style={{ margin: '0 0 0.5rem 0', color: '#0f172a' }}>{event.title}</h2>
            <p style={{ color: '#64748b', margin: '0 0 1.5rem 0', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <span>📍 {event.venue}</span>
              <span>🕒 {new Date(event.start_time).toLocaleString()}</span>
            </p>

            {error && (
              <div style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '0.75rem 1rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
                {error}
              </div>
            )}

            {ticketQR ? (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <CheckCircle2 size={48} style={{ color: '#16a34a', margin: '0 auto 0.5rem auto' }} />
                <h3 style={{ color: '#16a34a', margin: '0 0 0.5rem 0' }}>Registration Successful!</h3>
                <p style={{ color: '#475569' }}>Save or screenshot your personal Ticket QR code for check-in:</p>
                <img src={ticketQR} alt="Ticket QR" style={{ border: '4px solid #ffffff', borderRadius: '14px', boxShadow: '0 4px 14px rgba(0,0,0,0.1)', maxWidth: '200px', margin: '1rem auto' }} />
                <div>
                  <button className="primary-btn" onClick={() => navigate('/my-tickets')} style={{ marginTop: '1rem' }}>
                    View My Tickets
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ color: '#475569', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Your Name (Leader)</label>
                    <input type="text" value={profile?.full_name || ''} disabled style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b', borderRadius: '10px' }} />
                  </div>
                  <div>
                    <label style={{ color: '#475569', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Your USN</label>
                    <input type="text" value={profile?.usn || ''} disabled style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b', borderRadius: '10px' }} />
                  </div>
                </div>

                {event.is_team_event && (
                  <>
                    <hr style={{ borderColor: '#e2e8f0', margin: '0.5rem 0' }} />
                    <h4 style={{ margin: 0, color: '#4f46e5' }}>Team Details</h4>
                    <div>
                      <label style={{ color: '#475569', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Team Name</label>
                      <input type="text" value={teamName} onChange={e=>setTeamName(e.target.value)} required placeholder="Enter team name" style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '10px' }} />
                    </div>

                    {members.map((m, i) => (
                      <div key={i} style={{ padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
                        <h5 style={{ margin: '0 0 0.75rem 0', color: '#334155' }}>Team Member {i + 2}</h5>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                          <input placeholder="Name" value={m.name} onChange={e=>updateMember(i, 'name', e.target.value)} style={{ padding: '0.55rem 0.75rem', background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                          <input placeholder="USN" value={m.usn} onChange={e=>updateMember(i, 'usn', e.target.value)} style={{ padding: '0.55rem 0.75rem', background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                        </div>
                        <input placeholder="Phone Number" value={m.phone} onChange={e=>updateMember(i, 'phone', e.target.value)} style={{ width: '100%', padding: '0.55rem 0.75rem', background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px' }} />
                      </div>
                    ))}
                  </>
                )}

                <button type="submit" className="primary-btn" disabled={registering} style={{ width: '100%', marginTop: '0.5rem', padding: '0.85rem' }}>
                  {registering ? 'Registering...' : 'Confirm & Generate Ticket QR'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};
