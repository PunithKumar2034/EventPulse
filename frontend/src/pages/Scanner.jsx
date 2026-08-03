import { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { QrCode, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import './Dashboard.css';

export const Scanner = () => {
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    scannerRef.current = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    
    scannerRef.current.render(onScanSuccess, onScanFailure);

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => console.error("Failed to clear scanner", error));
      }
    };
  }, []);

  const onScanSuccess = async (decodedText) => {
    if (loading) return;

    try {
      setLoading(true);
      const payload = JSON.parse(decodedText);
      const token = payload.token || decodedText;

      if (!token) throw new Error("Invalid QR code format");

      if (scannerRef.current) scannerRef.current.pause();

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/checkin`, {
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
      setTimeout(() => {
        setScanResult(null);
        if (scannerRef.current && scannerRef.current.getState() === 2) {
          scannerRef.current.resume();
        }
      }, 3000);
    }
  };

  const onScanFailure = () => {
    // Ignore frequent scan failures while searching
  };

  return (
    <Layout>
      <div className="dashboard-page">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <h1>Ticket Scanner</h1>
            <p>Scan participant QR codes for rapid on-site check-in</p>
          </div>
          <div className="hero-actions">
            <button className="secondary-btn" onClick={() => navigate('/admin')}>
              <ArrowLeft size={16} /> Back to Admin
            </button>
          </div>
        </div>

        <div className="card-panel" style={{ maxWidth: '550px', margin: '0 auto', textAlign: 'center', padding: '2rem' }}>
          <div id="qr-reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }}></div>
          
          {scanResult && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              borderRadius: '12px',
              background: scanResult.type === 'success' ? 'rgba(74, 222, 128, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: scanResult.type === 'success' ? '#4ade80' : '#f87171',
              border: scanResult.type === 'success' ? '1px solid rgba(74, 222, 128, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontWeight: '600'
            }}>
              {scanResult.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              {scanResult.message}
            </div>
          )}
          
          {loading && <p style={{ color: '#fbbf24', marginTop: '1rem' }}>Processing check-in...</p>}
        </div>
      </div>
    </Layout>
  );
};
