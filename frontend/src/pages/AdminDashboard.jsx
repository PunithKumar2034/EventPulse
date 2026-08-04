import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  CalendarDays, 
  Users, 
  CheckCircle, 
  Ticket, 
  Clock, 
  MapPin 
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const AdminDashboard = () => {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({ totalEvents: 0, totalRegistrations: 0, checkedInPercentage: 0 });

  useEffect(() => {
    fetchEvents();
    fetchStats();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/events`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    }
  };

  const fetchStats = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${getApiBaseUrl()}/api/stats`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  // Dummy data for the chart to match the image structure
  const chartData = [
    { name: 'May 1', value: 20 },
    { name: 'May 8', value: 35 },
    { name: 'May 15', value: 25 },
    { name: 'May 22', value: 45 },
    { name: 'May 29', value: 70 },
  ];

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, Admin! Here's what's happening with your events.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Total Events</h3>
            <div className="stat-icon"><CalendarDays size={18} /></div>
          </div>
          <p className="stat-value">{stats.totalEvents}</p>
          <div className="stat-trend">+20% from last month</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Total Attendees</h3>
            <div className="stat-icon"><Users size={18} /></div>
          </div>
          <p className="stat-value">{stats.totalRegistrations}</p>
          <div className="stat-trend">+18% from last month</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Checked-in Rate</h3>
            <div className="stat-icon"><CheckCircle size={18} /></div>
          </div>
          <p className="stat-value">{stats.checkedInPercentage}%</p>
          <div className="stat-trend">+25% from last month</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Bookings</h3>
            <div className="stat-icon"><Ticket size={18} /></div>
          </div>
          <p className="stat-value">24</p>
          <div className="stat-trend">+12% from last month</div>
        </div>
      </div>

      <div className="dashboard-main-grid">
        {/* Upcoming Events Panel */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Upcoming Events</h3>
            <button className="panel-action">View All</button>
          </div>
          
          <div className="upcoming-events-list">
            {events.slice(0, 4).map(event => (
              <div className="event-list-item" key={event.id}>
                <div className="event-list-icon">
                  <CalendarDays size={24} />
                </div>
                <div className="event-list-details">
                  <h4 className="event-list-title">{event.title}</h4>
                  <div className="event-list-meta">
                    <span><Clock size={12} /> {new Date(event.start_time).toLocaleDateString()}</span>
                    <span><MapPin size={12} /> {event.venue}</span>
                  </div>
                </div>
                <button 
                  className="btn-primary" 
                  style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                  onClick={() => window.location.href=`/admin/events/${event.id}/results`}
                >
                  Results
                </button>
              </div>
            ))}
            
            {events.length === 0 && (
              <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', marginTop: '2rem' }}>
                No events found.
              </p>
            )}
          </div>
        </div>

        {/* Events Overview Chart Panel */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Events Overview</h3>
            <select style={{ 
              background: 'transparent', 
              color: 'var(--color-text-main)', 
              border: 'none', 
              outline: 'none',
              cursor: 'pointer'
            }}>
              <option>This Month</option>
              <option>Last Month</option>
            </select>
          </div>
          
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--color-surface)', 
                    borderColor: 'var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text-main)'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="var(--color-primary)" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: 'var(--color-surface)', stroke: 'var(--color-primary)', strokeWidth: 2 }} 
                  activeDot={{ r: 6, fill: 'var(--color-primary)', stroke: 'var(--color-surface)' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
