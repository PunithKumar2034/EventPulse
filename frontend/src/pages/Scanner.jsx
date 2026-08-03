import { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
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
    // Only process one scan at a time
    if (loading) return;

    try {
      setLoading(true);
      const payload = JSON.parse(decodedText);
      const token = payload.token;

      if (!token) throw new Error("Invalid QR code format");

      // Stop scanner temporarily if possible or just rely on loading state
      if (scannerRef.current) scannerRef.current.pause();

      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();
      
      if (!response.ok) {
        setScanResult({ type: 'error', message: data.error || data.details?.error || "Check-in failed" });
      } else {
        setScanResult({ type: 'success', message: data.message });
      }

    } catch (err) {
      setScanResult({ type: 'error', message: "Invalid QR format or network error" });
    } finally {
      setLoading(false);
      // Resume scanner after 3 seconds so admin can see the result
      setTimeout(() => {
        setScanResult(null);
        if (scannerRef.current && scannerRef.current.getState() === 2) {
          scannerRef.current.resume();
        }
      }, 3000);
    }
  };

  const onScanFailure = (error) => {
    // ignore frequent scan failures since it scans constantly
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Ticket Scanner</h1>
        <button className="secondary-btn" onClick={() => navigate('/admin')}>Back to Admin</button>
      </header>

      <div className="card" style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
        <div id="qr-reader" style={{ width: '100%' }}></div>
        
        {scanResult && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1rem',
            borderRadius: '8px',
            background: scanResult.type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)',
            color: scanResult.type === 'success' ? '#4ade80' : '#f87171',
            fontWeight: 'bold'
          }}>
            {scanResult.message}
          </div>
        )}
        
        {loading && <p style={{ color: '#fbbf24', marginTop: '1rem' }}>Processing check-in...</p>}
      </div>
    </div>
  );
};
