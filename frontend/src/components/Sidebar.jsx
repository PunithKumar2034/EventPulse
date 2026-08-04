import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Ticket, 
  Trophy, 
  ScanLine, 
  Settings,
  Plus,
  X
} from 'lucide-react';
import './Layout.css';

export const Sidebar = ({ isOpen, onClose }) => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const handleCreateEvent = () => {
    if (onClose) onClose();
    navigate('/admin/events/new');
  };

  return (
    <>
      {/* Translucent Backdrop on Mobile */}
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <CalendarDays size={18} color="white" />
          </div>
          <h2>EventPulse</h2>
          <button className="mobile-close-btn" onClick={onClose} title="Close Menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink 
            to="/dashboard" 
            onClick={handleNavClick}
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
          >
            <LayoutDashboard />
            <span>Dashboard</span>
          </NavLink>
          
          <NavLink 
            to="/dashboard" 
            onClick={handleNavClick}
            className="nav-item"
          >
            <CalendarDays />
            <span>Events</span>
          </NavLink>

          <NavLink 
            to="/my-tickets" 
            onClick={handleNavClick}
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
          >
            <Ticket />
            <span>My Tickets</span>
          </NavLink>

          <NavLink 
            to="/leaderboard" 
            onClick={handleNavClick}
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
          >
            <Trophy />
            <span>Leaderboard</span>
          </NavLink>

          {isAdmin && (
            <>
              <NavLink 
                to="/admin/scanner" 
                onClick={handleNavClick}
                className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
              >
                <ScanLine />
                <span>QR Scanner</span>
              </NavLink>
              <NavLink 
                to="/admin" 
                onClick={handleNavClick}
                className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
              >
                <Settings />
                <span>Admin Panel</span>
              </NavLink>
            </>
          )}
        </nav>

        {isAdmin && (
          <div className="sidebar-footer">
            <div style={{ textAlign: 'center', marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              Create and manage events seamlessly.
            </div>
            <button className="create-event-btn" onClick={handleCreateEvent}>
              <Plus size={18} />
              Create Event
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
