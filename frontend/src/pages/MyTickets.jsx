import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './Dashboard.css';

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

  if (loading) return <div>Loading your tickets...</div>;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>My Tickets</h1>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>Back to Events</button>
      </header>

      {tickets.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#94a3b8', marginTop: '2rem' }}>
          <p>You haven't registered for any events yet.</p>
        </div>
      ) : (
        <div className="events-grid">
          {tickets.map(ticket => (
            <div key={ticket.id} className="card event-card" style={{ textAlign: 'center' }}>
              <h3>{ticket.events.title}</h3>
              <p className="venue">📍 {ticket.events.venue}</p>
              <p className="time">🕒 {new Date(ticket.events.start_time).toLocaleString()}</p>
              
              <div style={{ margin: '1.5rem 0' }}>
                <img 
                  src={ticket.qr_code} 
                  alt="Ticket QR" 
                  style={{ 
                    border: '4px solid white', 
                    borderRadius: '12px', 
                    maxWidth: '100%',
                    opacity: ticket.checked_in ? 0.5 : 1
                  }} 
                />
              </div>

              {ticket.checked_in ? (
                <div style={{ color: '#4ade80', fontWeight: 'bold' }}>✅ Checked In</div>
              ) : (
                <div style={{ color: '#fbbf24' }}>Status: Registered (Pending Check-in)</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
