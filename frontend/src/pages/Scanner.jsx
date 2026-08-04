import { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { getApiBaseUrl } from '../config';
import './Dashboard.css';

export const Scanner = () => {
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Initialize Scanner
    scannerRef.current = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );
    
    scannerRef.current.render(onScanSuccess, onScanFailure);

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => console.error("Failed to clear scanner", error));
      }
    };
  }, []);

  const onScanSuccess = async (decodedText, decodedResult) => {
    if (loading) return;

    try {
      setLoading(true);
      let token = null;

      if (decodedText.includes('token=')) {
        try {
          const urlObj = new URL(decodedText);
          token = urlObj.searchParams.get('token');
        } catch (e) {
          token = decodedText.split('token=')[1]?.split('&')[0];
        }
      } else {
        try {
          const payload = JSON.parse(decodedText);
          token = payload.token || decodedText;
        } catch (e) {
          token = decodedText;
        }
      }

      if (!token) throw new Error("Invalid QR code format");

      if (scannerRef.current) scannerRef.current.pause();

      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${getApiBaseUrl()}/api/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();
      
      if (!response.ok) {
        setScanResult({ 
          type: 'warning', 
          message: data.error || "Check-in notice", 
          details: data.details?.registration || null,
          time: data.details?.checked_in_at
        });
      } else {
        setScanResult({ 
          type: 'success', 
          message: data.message || "Verified & Checked In!", 
          details: data.registration 
        });
      }

    } catch (err) {
      setScanResult({ type: 'error', message: "Invalid QR format or network error" });
    } finally {
      setLoading(false);
      setTimeout(() => {
        setScanResult(null);
        if (scannerRef.current && scannerRef.current.getState() === 2) {
          scannerRef.current.resume();
        }
      }, 4000);
    }
  };

  const onScanFailure = (error) => {
    // ignore frequent scan failures
  };

  return (
    <div className="dashboard-content" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="dashboard-header">
        <div>
          <h1>Ticket Scanner</h1>
          <p>Scan attendee ticket QR code for entry verification.</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/admin')}>Back to Admin</button>
      </div>

      <div className="panel" style={{ height: 'auto', textAlign: 'center' }}>
        <div id="qr-reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }}></div>
        
        {scanResult && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1.25rem',
            borderRadius: '12px',
            background: scanResult.type === 'success' 
              ? 'rgba(34, 197, 94, 0.15)' 
              : scanResult.type === 'warning'
              ? 'rgba(234, 179, 8, 0.15)'
              : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${
              scanResult.type === 'success' ? '#22c55e' : scanResult.type === 'warning' ? '#eab308' : '#ef4444'
            }`,
            color: '#ffffff',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', fontWeight: 'bold', color: scanResult.type === 'success' ? '#4ade80' : scanResult.type === 'warning' ? '#facc15' : '#f87171' }}>
              <span>{scanResult.type === 'success' ? '✅ VERIFIED & CHECKED IN' : scanResult.type === 'warning' ? '⚠️ ALREADY CHECKED IN' : '❌ INVALID TICKET'}</span>
            </div>
            
            <p style={{ margin: '0.5rem 0', fontWeight: '500' }}>{scanResult.message}</p>
            
            {scanResult.details && (
              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem' }}>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block' }}>Event</span>
                  <strong>{scanResult.details.events?.title || 'Event'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block' }}>Attendee / Team</span>
                  <strong>{scanResult.details.team_name || scanResult.details.profiles?.full_name || 'Participant'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block' }}>USN</span>
                  <strong>{scanResult.details.profiles?.usn || 'N/A'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-text-muted)', display: 'block' }}>Time</span>
                  <strong>{scanResult.details.checked_in_at ? new Date(scanResult.details.checked_in_at).toLocaleTimeString() : 'Just Now'}</strong>
                </div>
              </div>
            )}
          </div>
        )}
        
        {loading && <p style={{ color: '#fbbf24', marginTop: '1rem' }}>Verifying Ticket Code...</p>}
      </div>
    </div>
  );
};
