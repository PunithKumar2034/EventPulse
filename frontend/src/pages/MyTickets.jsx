import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { Ticket, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import './Dashboard.css';

export const MyTickets = () => {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (profile?.role === 'admin') {
      navigate('/admin');
    } else {
      fetchTickets();
    }
  }, [profile]);

  const fetchTickets = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events/my/tickets`, {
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

  return (
    <Layout>
      <div className="dashboard-page">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>My Tickets</h1>
            <p>Your registered event tickets and check-in QR codes</p>
          </div>
          <div className="hero-actions">
            <button className="secondary-btn" onClick={() => navigate('/dashboard')}>
              <ArrowLeft size={16} /> Back to Dashboard
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '3rem' }}>Loading your tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="card-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#64748b' }}>
            <Ticket size={48} style={{ margin: '0 auto 1rem auto', color: '#4f46e5' }} />
            <h3 style={{ color: '#0f172a' }}>No tickets found</h3>
            <p>You haven't registered for any events yet.</p>
            <button className="primary-btn" onClick={() => navigate('/dashboard')} style={{ marginTop: '1rem' }}>
              Browse Events
            </button>
          </div>
        ) : (
          <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
            {tickets.map(ticket => (
              <div key={ticket.id} className="card-panel" style={{ textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', color: '#0f172a' }}>{ticket.events.title}</h3>
                <p style={{ margin: '0.25rem 0', color: '#64748b', fontSize: '0.85rem' }}>📍 {ticket.events.venue}</p>
                <p style={{ margin: '0.25rem 0', color: '#64748b', fontSize: '0.85rem' }}>🕒 {new Date(ticket.events.start_time).toLocaleString()}</p>
                
                <div style={{ margin: '1.25rem 0' }}>
                  <img 
                    src={ticket.qr_code} 
                    alt="Ticket QR" 
                    style={{ 
                      border: '4px solid #ffffff', 
                      borderRadius: '12px', 
                      boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
                      maxWidth: '180px',
                      opacity: ticket.checked_in ? 0.6 : 1
                    }} 
                  />
                </div>

                {ticket.checked_in ? (
                  <div className="status-pill confirmed" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <CheckCircle size={14} /> Checked In
                  </div>
                ) : (
                  <div className="status-pill upcoming" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Clock size={14} /> Registered (Pending Check-in)
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
