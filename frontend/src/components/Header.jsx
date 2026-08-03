import { useAuth } from '../contexts/AuthContext';
import { Search, Bell, LogOut } from 'lucide-react';
import './Layout.css';

export const Header = () => {
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <header className="header">
      <div className="header-search">
        <Search />
        <input type="text" placeholder="Search events, attendees, venues..." />
      </div>

      <div className="header-actions">
        <button className="notification-btn">
          <Bell size={20} />
          <span className="notification-badge"></span>
        </button>

        <div className="user-profile" onClick={handleLogout} title="Click to logout">
          <div className="avatar">
            {getInitials(profile?.full_name)}
          </div>
          <div className="user-info">
            <span className="user-name">{profile?.full_name || 'User'}</span>
            <span className="user-role">{profile?.role || 'Member'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
