import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { CalendarDays, MapPin, Clock } from 'lucide-react';
import './DashboardViolet.css';

export const MyTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/events/my/tickets`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setTickets(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem' }}>Loading your tickets...</div>;

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <h1>My Tickets</h1>
          <p>View and manage your registered event tickets.</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>Back to Events</button>
      </div>

      {tickets.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', marginTop: '2rem' }}>
          <p>You haven't registered for any events yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {tickets.map(ticket => (
            <div key={ticket.id} className="panel" style={{ height: 'auto', textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{ticket.events.title}</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'center', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><MapPin size={14} /> {ticket.events.venue}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Clock size={14} /> {new Date(ticket.events.start_time).toLocaleString()}</span>
              </div>
              
              <div style={{ margin: '1.5rem 0', background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: '12px', display: 'inline-block', border: '1px solid var(--color-border)' }}>
                <img 
                  src={ticket.qr_code} 
                  alt="Ticket QR" 
                  style={{ 
                    borderRadius: '8px', 
                    maxWidth: '100%',
                    width: '180px',
                    height: '180px',
                    opacity: ticket.checked_in ? 0.5 : 1
                  }} 
                />
              </div>

              {ticket.checked_in ? (
                <div style={{ color: '#4ade80', fontWeight: 'bold' }}>✅ Checked In</div>
              ) : (
                <div style={{ color: 'var(--color-secondary)' }}>Status: Registered (Pending Check-in)</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
