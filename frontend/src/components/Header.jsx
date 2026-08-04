import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getApiBaseUrl } from '../config';
import { Search, Bell, Menu, CalendarDays, Ticket, Trophy, CheckCheck, Sparkles, LogOut, X } from 'lucide-react';
import './Layout.css';

export const Header = ({ onToggleMobileMenu }) => {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // Poll every 15 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      const res = await fetch(`${getApiBaseUrl()}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      await fetch(`${getApiBaseUrl()}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          fetch(`${getApiBaseUrl()}/api/notifications/${notif.id}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${session.access_token}` }
          });
        }
      } catch (err) {}
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
    }

    setShowNotifications(false);

    // Route based on notification type
    if (notif.type === 'registration') {
      navigate('/my-tickets');
    } else if (notif.type === 'result') {
      navigate('/leaderboard');
    } else {
      navigate('/dashboard');
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    await signOut();
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getIcon = (type) => {
    switch (type) {
      case 'registration': return <Ticket size={16} color="#c084fc" />;
      case 'event_created': return <CalendarDays size={16} color="#60a5fa" />;
      case 'result': return <Trophy size={16} color="#facc15" />;
      default: return <Bell size={16} color="#a7f3d0" />;
    }
  };

  const formatTime = (isoStr) => {
    if (!isoStr) return '';
    const diff = Math.floor((new Date() - new Date(isoStr)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <>
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button 
            className="mobile-menu-toggle" 
            onClick={onToggleMobileMenu} 
            title="Toggle Navigation Menu"
            aria-label="Toggle navigation menu"
          >
            <Menu size={24} />
          </button>

          <div className="header-search">
            <Search />
            <input type="text" placeholder="Search events, attendees, venues..." />
          </div>
        </div>

        <div className="header-actions">
          {/* Notification Bell Button & Popover */}
          <div className="notification-wrapper" ref={dropdownRef}>
            <button 
              className="notification-btn" 
              onClick={() => setShowNotifications(prev => !prev)}
              title="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>

            {/* Notifications Dropdown Panel */}
            {showNotifications && (
              <div className="notification-dropdown">
                <div className="notification-dropdown-header">
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Notifications</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                    </span>
                  </div>
                  {unreadCount > 0 && (
                    <button className="mark-read-btn" onClick={markAllAsRead}>
                      <CheckCheck size={14} /> Mark read
                    </button>
                  )}
                </div>

                <div className="notification-list">
                  {notifications.length === 0 ? (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      <Sparkles size={24} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                      <p style={{ margin: 0, fontSize: '0.85rem' }}>No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div 
                        key={n.id} 
                        className={`notification-item ${!n.read ? 'unread' : ''}`}
                        onClick={() => handleNotificationClick(n)}
                      >
                        <div className="notification-icon">
                          {getIcon(n.type)}
                        </div>
                        <div className="notification-content">
                          <p className="notification-text">{n.message}</p>
                          <span className="notification-time">{formatTime(n.created_at)}</span>
                        </div>
                        {!n.read && <span className="unread-dot" />}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile - Opens Logout Confirmation Modal */}
          <div className="user-profile" onClick={() => setShowLogoutModal(true)} title="Profile & Logout">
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

      {/* LOGOUT CONFIRMATION POPUP MODAL */}
      {showLogoutModal && (
        <div className="payment-modal-overlay" style={{ zIndex: 3000 }}>
          <div className="payment-modal-card" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
              <LogOut size={26} color="#ef4444" />
            </div>
            
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: '#ffffff' }}>Confirm Logout</h3>
            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.9rem', color: 'var(--color-text-muted)', lineHeight: 1.4 }}>
              Are you sure you want to log out of your <strong>EventPulse</strong> account?
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button 
                className="secondary-btn" 
                onClick={() => setShowLogoutModal(false)} 
                style={{ flex: 1, padding: '0.75rem' }}
              >
                Cancel
              </button>
              <button 
                className="btn-primary" 
                onClick={handleConfirmLogout} 
                style={{ flex: 1, padding: '0.75rem', background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', color: 'white', border: 'none' }}
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
