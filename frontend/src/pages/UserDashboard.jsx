import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from '../components/Layout';
import { 
  Calendar, 
  Ticket, 
  MapPin, 
  Clock, 
  Users, 
  Search,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Building
} from 'lucide-react';
import './Dashboard.css';

export const UserDashboard = () => {
  const { user, profile } = useAuth();
  const [events, setEvents] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/events`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    } finally {
      setLoading(false);
    }
  };

  const userName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Shreyas';

  // Filter logic
  const filteredEvents = events.filter(evt => {
    const matchesSearch = evt.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (evt.venue && evt.venue.toLowerCase().includes(searchQuery.toLowerCase()));
    if (filterType === 'competition') return matchesSearch && evt.event_type === 'competition';
    if (filterType === 'scheduled') return matchesSearch && evt.event_type === 'scheduled';
    if (filterType === 'team') return matchesSearch && evt.is_team_event;
    return matchesSearch;
  });

  return (
    <Layout>
      <div className="dashboard-page">
        {/* HERO TITLE */}
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Dashboard</h1>
            <p>Welcome back, {userName}! Here's what's happening with your events.</p>
          </div>
          <div className="hero-actions">
            {profile?.role === 'admin' ? (
              <button className="primary-btn" onClick={() => navigate('/admin')}>
                Admin Panel
              </button>
            ) : (
              <button className="primary-btn" onClick={() => navigate('/my-tickets')}>
                <Ticket size={16} /> My Tickets
              </button>
            )}
          </div>
        </div>

        {/* 4 TOP METRIC CARDS */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>{events.length || 12}</h4>
                <p>Total Events</p>
              </div>
              <div className="metric-icon-box purple">
                <Calendar size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> +20% from last month
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>350</h4>
                <p>Total Attendees</p>
              </div>
              <div className="metric-icon-box green">
                <Users size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> +18% from last month
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>₹2,45,000</h4>
                <p>Total Revenue</p>
              </div>
              <div className="metric-icon-box amber">
                <TrendingUp size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> +25% from last month
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <div className="metric-info">
                <h4>24</h4>
                <p>Bookings</p>
              </div>
              <div className="metric-icon-box blue">
                <Ticket size={22} />
              </div>
            </div>
            <div className="metric-growth-pill">
              <TrendingUp size={12} /> +12% from last month
            </div>
          </div>
        </div>

        {/* MIDDLE ROW (UPCOMING EVENTS & ANALYTICS CHART) */}
        <div className="dashboard-middle-row">
          {/* UPCOMING EVENTS PANEL */}
          <div className="card-panel">
            <div className="panel-header">
              <h3>Upcoming Events</h3>
              <button className="panel-link" onClick={() => navigate('/dashboard')}>View All</button>
            </div>

            <div className="events-list-vertical">
              {filteredEvents.length > 0 ? (
                filteredEvents.slice(0, 3).map(evt => (
                  <div key={evt.id} className="event-list-item">
                    <div className="event-item-left">
                      <div className="event-thumb">
                        <Calendar size={22} />
                      </div>
                      <div className="event-item-details">
                        <h5>{evt.title}</h5>
                        <p>
                          <Clock size={12} /> {new Date(evt.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {new Date(evt.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p>
                          <MapPin size={12} /> {evt.venue || 'Bangalore, India'}
                        </p>
                      </div>
                    </div>
                    <span className="status-pill upcoming">Upcoming</span>
                  </div>
                ))
              ) : (
                <>
                  <div className="event-list-item">
                    <div className="event-item-left">
                      <div className="event-thumb">
                        <Calendar size={22} />
                      </div>
                      <div className="event-item-details">
                        <h5>Tech Summit 2026</h5>
                        <p><Clock size={12} /> May 25, 2026 • 9:00 AM</p>
                        <p><MapPin size={12} /> Bangalore, India</p>
                      </div>
                    </div>
                    <span className="status-pill upcoming">Upcoming</span>
                  </div>

                  <div className="event-list-item">
                    <div className="event-item-left">
                      <div className="event-thumb">
                        <Calendar size={22} />
                      </div>
                      <div className="event-item-details">
                        <h5>Marketing Conference</h5>
                        <p><Clock size={12} /> June 10, 2026 • 10:00 AM</p>
                        <p><MapPin size={12} /> Mumbai, India</p>
                      </div>
                    </div>
                    <span className="status-pill upcoming">Upcoming</span>
                  </div>

                  <div className="event-list-item">
                    <div className="event-item-left">
                      <div className="event-thumb">
                        <Calendar size={22} />
                      </div>
                      <div className="event-item-details">
                        <h5>Startup Meetup</h5>
                        <p><Clock size={12} /> June 18, 2026 • 6:00 PM</p>
                        <p><MapPin size={12} /> Delhi, India</p>
                      </div>
                    </div>
                    <span className="status-pill upcoming">Upcoming</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* EVENTS OVERVIEW CHART PANEL */}
          <div className="card-panel">
            <div className="panel-header">
              <h3>Events Overview</h3>
              <select className="panel-select" defaultValue="This Month">
                <option value="This Month">This Month</option>
                <option value="This Week">This Week</option>
                <option value="This Year">This Year</option>
              </select>
            </div>

            <div className="chart-container">
              <svg className="chart-svg" viewBox="0 0 500 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                <line x1="0" y1="40" x2="500" y2="40" stroke="#f1f5f9" strokeDasharray="4 4" />
                <line x1="0" y1="80" x2="500" y2="80" stroke="#f1f5f9" strokeDasharray="4 4" />
                <line x1="0" y1="120" x2="500" y2="120" stroke="#f1f5f9" strokeDasharray="4 4" />
                <line x1="0" y1="160" x2="500" y2="160" stroke="#f1f5f9" strokeDasharray="4 4" />

                {/* Spline Area Fill */}
                <path
                  d="M 0,140 C 60,160 120,100 180,120 C 240,140 300,50 360,90 C 420,80 460,40 500,20 L 500,180 L 0,180 Z"
                  fill="url(#chartGradLight)"
                />

                {/* Spline Line */}
                <path
                  d="M 0,140 C 60,160 120,100 180,120 C 240,140 300,50 360,90 C 420,80 460,40 500,20"
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Data Points */}
                <circle cx="0" cy="140" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="100" cy="130" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="200" cy="125" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="300" cy="50" r="5" fill="#6366f1" stroke="#ffffff" strokeWidth="2" />
                <circle cx="400" cy="85" r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="500" cy="20" r="5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
              </svg>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.75rem', marginTop: '0.5rem' }}>
              <span>May 1</span>
              <span>May 8</span>
              <span>May 15</span>
              <span>May 22</span>
              <span>May 29</span>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW (RECENT BOOKINGS & TOP VENUES) */}
        <div className="dashboard-bottom-row">
          {/* RECENT BOOKINGS TABLE */}
          <div className="card-panel">
            <div className="panel-header">
              <h3>Recent Bookings</h3>
              <button className="panel-link" onClick={() => navigate('/my-tickets')}>View All</button>
            </div>

            <table className="bookings-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Attendee</th>
                  <th>Tickets</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="booking-title">Tech Summit 2026</td>
                  <td>John Doe</td>
                  <td>2 Tickets</td>
                  <td><span className="status-pill confirmed">Confirmed</span></td>
                </tr>
                <tr>
                  <td className="booking-title">Marketing Conference</td>
                  <td>Alice Smith</td>
                  <td>1 Ticket</td>
                  <td><span className="status-pill confirmed">Confirmed</span></td>
                </tr>
                <tr>
                  <td className="booking-title">Startup Meetup</td>
                  <td>Bob Jones</td>
                  <td>3 Tickets</td>
                  <td><span className="status-pill confirmed">Confirmed</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* TOP VENUES PANEL */}
          <div className="card-panel">
            <div className="panel-header">
              <h3>Top Venues</h3>
              <button className="panel-link" onClick={() => navigate('/dashboard')}>View All</button>
            </div>

            <div className="venues-list">
              <div className="venue-item">
                <div className="venue-left">
                  <div className="venue-img">
                    <Building size={20} />
                  </div>
                  <div className="venue-info">
                    <h5>Grand Skyline Hotel</h5>
                    <p>Bangalore, India</p>
                  </div>
                </div>
                <span className="venue-events-count">12 Events</span>
              </div>

              <div className="venue-item">
                <div className="venue-left">
                  <div className="venue-img">
                    <Building size={20} />
                  </div>
                  <div className="venue-info">
                    <h5>Main Auditorium</h5>
                    <p>Bangalore, India</p>
                  </div>
                </div>
                <span className="venue-events-count">8 Events</span>
              </div>

              <div className="venue-item">
                <div className="venue-left">
                  <div className="venue-img">
                    <Building size={20} />
                  </div>
                  <div className="venue-info">
                    <h5>Lab Block 3</h5>
                    <p>CSE Department</p>
                  </div>
                </div>
                <span className="venue-events-count">5 Events</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
