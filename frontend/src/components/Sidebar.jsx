import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Ticket, 
  Trophy, 
  ScanLine, 
  Settings,
  Plus
} from 'lucide-react';
import './Layout.css';

export const Sidebar = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <CalendarDays size={18} color="white" />
        </div>
        <h2>EventPulse</h2>
      </div>

      <nav className="sidebar-nav">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <LayoutDashboard />
          <span>Dashboard</span>
        </NavLink>
        
        <NavLink 
          to="/dashboard" 
          className="nav-item"
        >
          <CalendarDays />
          <span>Events</span>
        </NavLink>

        <NavLink 
          to="/my-tickets" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <Ticket />
          <span>My Tickets</span>
        </NavLink>

        <NavLink 
          to="/leaderboard" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <Trophy />
          <span>Leaderboard</span>
        </NavLink>

        {isAdmin && (
          <>
            <NavLink 
              to="/admin/scanner" 
              className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            >
              <ScanLine />
              <span>QR Scanner</span>
            </NavLink>
            <NavLink 
              to="/admin" 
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
          <button className="create-event-btn" onClick={() => navigate('/admin/events/new')}>
            <Plus size={18} />
            Create Event
          </button>
        </div>
      )}
    </aside>
  );
};
