import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { TicketCard } from '../components/TicketCard';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const MyTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${getApiBaseUrl()}/api/events/my/tickets`, {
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
          <p>View, manage, and download your movie-style event passes.</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>Back to Events</button>
      </div>

      {tickets.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', marginTop: '2rem' }}>
          <p>You haven't registered for any events yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '2rem', justifyContent: 'center' }}>
          {tickets.map(ticket => (
            <TicketCard 
              key={ticket.id} 
              ticket={ticket} 
              attendeeName={profile?.full_name} 
              attendeeUsn={profile?.usn} 
            />
          ))}
        </div>
      )}
    </div>
  );
};
