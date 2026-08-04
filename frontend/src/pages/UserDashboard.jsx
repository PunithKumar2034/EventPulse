import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { CalendarDays, MapPin, Clock, Users, User, Ticket, CheckCircle, CreditCard, Sparkles } from 'lucide-react';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const UserDashboard = () => {
  const [events, setEvents] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch All Events
      const eventsRes = await fetch(`${getApiBaseUrl()}/api/events`);
      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData);
      }

      // Fetch User's Registered Events
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        const ticketsRes = await fetch(`${getApiBaseUrl()}/api/events/my/tickets`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (ticketsRes.ok) {
          const ticketsData = await ticketsRes.json();
          setMyTickets(ticketsData);
        }
      }
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const registeredEventIds = new Set(myTickets.map(t => t.event_id));

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <h1>User Dashboard</h1>
          <p>Explore upcoming events and manage your event participation.</p>
        </div>
      </div>

      {/* SECTION 1: MY REGISTERED EVENTS */}
      {myTickets.length > 0 && (
        <div style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Ticket size={22} color="#c084fc" />
            <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#ffffff' }}>My Registered Events</h2>
            <span style={{ fontSize: '0.8rem', background: 'rgba(192, 132, 252, 0.2)', color: '#c084fc', padding: '0.2rem 0.6rem', borderRadius: '12px', fontWeight: 600 }}>
              {myTickets.length} Registered
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {myTickets.map(ticket => (
              <div 
                key={ticket.id} 
                className="panel" 
                style={{ 
                  height: 'auto', 
                  gap: '1rem', 
                  border: '1px solid rgba(192, 132, 252, 0.4)',
                  background: 'linear-gradient(135deg, rgba(49, 27, 146, 0.25) 0%, rgba(30, 27, 75, 0.4) 100%)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#f3e8ff' }}>{ticket.events?.title}</h3>
                  <span style={{ 
                    fontSize: '0.75rem', 
                    padding: '0.25rem 0.6rem', 
                    borderRadius: '12px', 
                    fontWeight: 700,
                    background: ticket.checked_in ? 'rgba(74, 222, 128, 0.2)' : 'rgba(168, 85, 247, 0.2)',
                    color: ticket.checked_in ? '#4ade80' : '#c084fc',
                    border: `1px solid ${ticket.checked_in ? '#4ade80' : '#c084fc'}`
                  }}>
                    {ticket.checked_in ? '✓ Checked In' : 'Registered'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><MapPin size={14} /> {ticket.events?.venue}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Clock size={14} /> {new Date(ticket.events?.start_time).toLocaleString()}</span>
                  {ticket.amount_paid > 0 ? (
                    <span style={{ color: '#4ade80', fontWeight: 600 }}>💳 Fee Paid: ₹{ticket.amount_paid} ({ticket.payment_method || 'Paid'})</span>
                  ) : (
                    <span style={{ color: '#a7f3d0' }}>🎉 Free Entry</span>
                  )}
                </div>

                <button 
                  className="secondary-btn" 
                  style={{ width: '100%', marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  onClick={() => navigate('/my-tickets')}
                >
                  <Ticket size={16} /> View Ticket Pass
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: ALL UPCOMING EVENTS */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <CalendarDays size={22} color="#60a5fa" />
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#ffffff' }}>All Upcoming Events</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {events.map(event => {
          const isRegistered = registeredEventIds.has(event.id);
          return (
            <div key={event.id} className="panel" style={{ height: 'auto', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div className="stat-icon">
                    <CalendarDays size={20} />
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{event.title}</h3>
                </div>
                
                {/* Fee Badge */}
                {event.is_paid && event.registration_fee > 0 ? (
                  <span style={{ fontSize: '0.8rem', background: 'rgba(234, 179, 8, 0.2)', color: '#facc15', border: '1px solid #facc15', padding: '0.2rem 0.6rem', borderRadius: '12px', fontWeight: 700 }}>
                    ₹{event.registration_fee}
                  </span>
                ) : (
                  <span style={{ fontSize: '0.8rem', background: 'rgba(74, 222, 128, 0.2)', color: '#4ade80', border: '1px solid #4ade80', padding: '0.2rem 0.6rem', borderRadius: '12px', fontWeight: 700 }}>
                    FREE
                  </span>
                )}
              </div>
              
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
                {event.description}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                <div className="event-list-meta">
                  <span><MapPin size={14} /> {event.venue}</span>
                </div>
                <div className="event-list-meta">
                  <span><Clock size={14} /> {new Date(event.start_time).toLocaleString()}</span>
                </div>
                <div className="event-list-meta">
                  {event.is_team_event ? (
                    <span><Users size={14} /> Team Event (Max: {event.max_team_size})</span>
                  ) : (
                    <span><User size={14} /> Solo Event</span>
                  )}
                </div>
              </div>

              {isRegistered ? (
                <button 
                  className="secondary-btn" 
                  style={{ width: '100%', marginTop: 'auto', color: '#4ade80', borderColor: '#4ade80' }}
                  onClick={() => navigate('/my-tickets')}
                >
                  ✓ Registered (View Ticket)
                </button>
              ) : (
                <button 
                  className="btn-primary" 
                  style={{ width: '100%', marginTop: 'auto' }}
                  onClick={() => navigate(`/events/${event.id}/register`)}
                >
                  {event.is_paid && event.registration_fee > 0 ? `Register (₹${event.registration_fee})` : 'Register Now'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
