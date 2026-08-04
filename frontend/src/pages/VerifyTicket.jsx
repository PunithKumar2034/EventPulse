import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getApiBaseUrl } from '../config';
import { CheckCircle, AlertTriangle, XCircle, ArrowLeft, ShieldCheck, MapPin, Calendar, User } from 'lucide-react';
import './DashboardViolet.css';

export const VerifyTicket = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('verifying'); // 'success' | 'warning' | 'error'
  const [message, setMessage] = useState('');
  const [ticketDetails, setTicketDetails] = useState(null);

  useEffect(() => {
    if (token) {
      verifyAndCheckIn();
    } else {
      setStatus('error');
      setMessage('No ticket verification token provided.');
      setLoading(false);
    }
  }, [token]);

  const verifyAndCheckIn = async () => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${getApiBaseUrl()}/api/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': session?.access_token ? `Bearer ${session.access_token}` : ''
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 400 && data.details?.registration) {
          setStatus('warning');
          setMessage(data.error || 'Ticket was already checked in.');
          setTicketDetails(data.details.registration);
        } else {
          setStatus('error');
          setMessage(data.error || 'Invalid or unrecognized ticket QR code.');
        }
      } else {
        setStatus('success');
        setMessage(data.message || 'Ticket verified successfully!');
        setTicketDetails(data.registration);
      }
    } catch (err) {
      setStatus('error');
      setMessage('Network error while verifying ticket.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-content" style={{ maxWidth: '600px', margin: '2rem auto' }}>
      <div className="dashboard-header" style={{ textAlign: 'center', display: 'block' }}>
        <ShieldCheck size={48} style={{ color: '#c084fc', marginBottom: '0.5rem' }} />
        <h1>Ticket Verification</h1>
        <p>Real-time event check-in and entry pass validation</p>
      </div>

      <div className="panel" style={{ height: 'auto', textAlign: 'center', padding: '2rem' }}>
        {loading ? (
          <div style={{ padding: '2rem 0' }}>
            <div className="stat-icon" style={{ margin: '0 auto 1rem auto' }}>
              <ShieldCheck size={28} />
            </div>
            <h3>Verifying Ticket Code...</h3>
            <p style={{ color: 'var(--color-text-muted)' }}>Connecting to event check-in service</p>
          </div>
        ) : (
          <div>
            {/* Status Header Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.5rem',
              borderRadius: '30px',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              marginBottom: '1.5rem',
              background: status === 'success' ? 'rgba(74, 222, 128, 0.2)' : status === 'warning' ? 'rgba(250, 204, 21, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              color: status === 'success' ? '#4ade80' : status === 'warning' ? '#facc15' : '#f87171',
              border: `1px solid ${status === 'success' ? '#4ade80' : status === 'warning' ? '#facc15' : '#f87171'}`
            }}>
              {status === 'success' && <CheckCircle size={22} />}
              {status === 'warning' && <AlertTriangle size={22} />}
              {status === 'error' && <XCircle size={22} />}
              <span>
                {status === 'success' ? 'VERIFIED & CHECKED IN' : status === 'warning' ? 'ALREADY CHECKED IN' : 'INVALID TICKET'}
              </span>
            </div>

            <h3 style={{ marginBottom: '1.5rem', color: '#f3e8ff' }}>{message}</h3>

            {/* Ticket Card Details */}
            {ticketDetails && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '12px',
                padding: '1.5rem',
                border: '1px solid var(--color-border)',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                marginBottom: '2rem'
              }}>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}>Event Title</span>
                  <h3 style={{ margin: '0.2rem 0 0 0', color: '#ffffff' }}>{ticketDetails.events?.title || 'Event'}</h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}>Attendee / Team</span>
                    <p style={{ margin: '0.2rem 0 0 0', fontWeight: '600', color: '#e9d5ff' }}>{ticketDetails.team_name || ticketDetails.profiles?.full_name || 'Participant'}</p>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}>USN</span>
                    <p style={{ margin: '0.2rem 0 0 0', fontWeight: '600', color: '#e9d5ff' }}>{ticketDetails.profiles?.usn || 'N/A'}</p>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}>Venue</span>
                    <p style={{ margin: '0.2rem 0 0 0', fontWeight: '600', color: '#e9d5ff' }}>{ticketDetails.events?.venue || 'Main Venue'}</p>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}>Check-in Time</span>
                    <p style={{ margin: '0.2rem 0 0 0', fontWeight: '600', color: '#e9d5ff' }}>
                      {ticketDetails.checked_in_at ? new Date(ticketDetails.checked_in_at).toLocaleTimeString() : 'Just Now'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <button className="secondary-btn" onClick={() => navigate('/admin')}>
                <ArrowLeft size={16} style={{ marginRight: '0.5rem' }} /> Admin Dashboard
              </button>
              <button className="primary-btn" onClick={() => navigate('/admin/scanner')}>
                Open Camera Scanner
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
