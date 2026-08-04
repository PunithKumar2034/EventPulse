import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Download, Calendar, MapPin, User, Ticket, CheckCircle, Clock } from 'lucide-react';
import './TicketCard.css';

export const TicketCard = ({ ticket, attendeeName, attendeeUsn }) => {
  const ticketRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const event = ticket.events || ticket;
  const isCheckedIn = ticket.checked_in;
  const ticketId = ticket.id ? ticket.id.substring(0, 8).toUpperCase() : 'PASS';
  
  const formattedDate = event.start_time 
    ? new Date(event.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'TBA';

  const formattedTime = event.start_time
    ? new Date(event.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    : 'TBA';

  const handleDownload = async () => {
    if (!ticketRef.current) return;
    setDownloading(true);

    try {
      // Use html2canvas to capture ticket card element
      const canvas = await html2canvas(ticketRef.current, {
        scale: 3, // High DPI rendering
        useCORS: true,
        backgroundColor: null, // Preserve rounded transparent corners/background
        logging: false,
      });

      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const filename = `${(event.title || 'Event').replace(/\s+/g, '_')}_Ticket.png`;
      link.href = image;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to download ticket image:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="ticket-container">
      {/* Movie / Concert Ticket Element */}
      <div 
        ref={ticketRef} 
        className={`ticket-card ${isCheckedIn ? 'checked-in' : ''}`}
      >
        {/* Top Header Stub */}
        <div className="ticket-header">
          <span className="ticket-brand">⚡ EVENT PULSE PASS</span>
          <span className={`ticket-badge ${isCheckedIn ? 'checked' : 'active'}`}>
            {isCheckedIn ? '✓ CHECKED IN' : 'ADMIT ONE'}
          </span>
        </div>

        {/* Main Details Body */}
        <div className="ticket-body">
          <h2 className="ticket-title">{event.title || 'Event Pass'}</h2>
          
          <div className="ticket-grid">
            <div className="ticket-info-group">
              <span className="ticket-label">Date & Time</span>
              <span className="ticket-value">{formattedDate} • {formattedTime}</span>
            </div>

            <div className="ticket-info-group">
              <span className="ticket-label">Venue</span>
              <span className="ticket-value">{event.venue || 'Main Venue'}</span>
            </div>

            <div className="ticket-info-group">
              <span className="ticket-label">Attendee / Team</span>
              <span className="ticket-value">{ticket.team_name || attendeeName || 'Participant'}</span>
            </div>

            <div className="ticket-info-group">
              <span className="ticket-label">Ticket ID / USN</span>
              <span className="ticket-value">#{ticketId} {attendeeUsn ? `(${attendeeUsn})` : ''}</span>
            </div>

            <div className="ticket-info-group">
              <span className="ticket-label">Amount Paid</span>
              <span className="ticket-value" style={{ color: '#4ade80', fontWeight: 700 }}>
                {ticket.amount_paid > 0 
                  ? `₹${ticket.amount_paid} (${ticket.payment_method || 'Paid'})` 
                  : (event.is_paid && event.registration_fee > 0 ? `₹${event.registration_fee}` : 'FREE Entry')}
              </span>
            </div>
          </div>
        </div>

        {/* Circular Notch & Dashed Cutout Line */}
        <div className="ticket-divider-container">
          <div className="ticket-notch-left" />
          <div className="ticket-dashed-line" />
          <div className="ticket-notch-right" />
        </div>

        {/* Bottom QR Code Entry Stub */}
        <div className="ticket-stub">
          <div className="ticket-qr-frame">
            <img 
              src={ticket.qr_code} 
              alt="Entry QR Code" 
              style={{ opacity: isCheckedIn ? 0.6 : 1 }}
            />
          </div>
          
          <div className="ticket-stub-footer">
            <span className="ticket-stub-code">SCAN AT ENTRY • TOKEN ID</span>
            {isCheckedIn ? (
              <span className="ticket-status-tag" style={{ color: '#4ade80' }}>
                <CheckCircle size={14} style={{ display: 'inline', marginRight: 4 }} /> 
                Already Checked In
              </span>
            ) : (
              <span className="ticket-status-tag" style={{ color: '#c084fc' }}>
                Present QR Code at Gate
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Download Action Button */}
      <button 
        onClick={handleDownload} 
        disabled={downloading}
        className="download-btn"
      >
        <Download size={18} />
        {downloading ? 'Generating Image...' : 'Download Ticket (Image)'}
      </button>
    </div>
  );
};
