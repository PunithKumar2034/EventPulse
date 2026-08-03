import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  Calendar, 
  Ticket, 
  Trophy, 
  QrCode, 
  Settings, 
  Search, 
  Bell, 
  Plus, 
  LogOut,
  Sparkles,
  User,
  ChevronDown
} from 'lucide-react';
import './Layout.css';

export const Layout = ({ children, onCreateEventClick }) => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const isAdmin = profile?.role === 'admin';

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Events', path: '/events', icon: Calendar },
  ];

  if (!isAdmin) {
    navItems.push({ label: 'My Tickets', path: '/my-tickets', icon: Ticket });
  }

  navItems.push({ label: 'Leaderboard', path: '/leaderboard', icon: Trophy });

  if (isAdmin) {
    navItems.push(
      { label: 'QR Scanner', path: '/admin/scanner', icon: QrCode },
      { label: 'Admin Panel', path: '/admin', icon: Settings }
    );
  }

  const userName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="app-layout">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-brand" onClick={() => navigate('/dashboard')}>
          <div className="brand-icon">
            <Sparkles className="icon" />
          </div>
          <div className="brand-text">
            <h2>EventPulse</h2>
            <span>Event Management System</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={idx}
                className={`menu-item ${isActive ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <Icon className="menu-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* SIDEBAR CTA BOX (Hidden when on Admin pages) */}
        {!location.pathname.startsWith('/admin') && (
          <div className="sidebar-cta-card">
            <div className="cta-icon-wrapper">
              <Calendar className="cta-icon" />
            </div>
            <p className="cta-text">Create and manage events seamlessly.</p>
            {isAdmin ? (
              <button 
                className="cta-btn" 
                onClick={() => {
                  navigate('/admin?create=true');
                  if (onCreateEventClick) {
                    onCreateEventClick();
                  }
                }}
              >
                <Plus size={16} /> Create Event
              </button>
            ) : (
              <button className="cta-btn" onClick={() => navigate('/my-tickets')}>
                <Ticket size={16} /> View Tickets
              </button>
            )}
          </div>
        )}
      </aside>

      {/* MAIN CONTAINER */}
      <div className="main-wrapper">
        {/* TOP HEADER */}
        <header className="top-header">
          <div className="header-search">
            <Search className="search-icon" size={18} />
            <input 
              type="text" 
              placeholder="Search events, attendees, venues..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="header-right">
            <button className="icon-btn notification-btn" title="Notifications">
              <Bell size={20} />
              <span className="notification-badge">3</span>
            </button>

            <div className="profile-wrapper">
              <div 
                className="profile-pill" 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
              >
                <div className="avatar">
                  {userInitials || <User size={16} />}
                </div>
                <div className="profile-info">
                  <span className="profile-name">{userName}</span>
                  <span className="profile-role">{isAdmin ? 'Admin' : 'Student'}</span>
                </div>
                <ChevronDown size={14} className="dropdown-arrow" />
              </div>

              {showProfileMenu && (
                <div className="profile-dropdown-menu">
                  <div className="dropdown-header">
                    <strong>{userName}</strong>
                    <small>{user?.email}</small>
                  </div>
                  <hr />
                  <button className="dropdown-item logout" onClick={handleLogout}>
                    <LogOut size={16} /> Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* CONTENT BODY */}
        <main className="content-area">
          {children}
        </main>
      </div>
    </div>
  );
};
