import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { getApiBaseUrl } from '../config';
import './DashboardViolet.css';

export const CreateEvent = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [eventType, setEventType] = useState('scheduled');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isTeamEvent, setIsTeamEvent] = useState(false);
  const [maxTeamSize, setMaxTeamSize] = useState(1);
  const [isPaid, setIsPaid] = useState(false);
  const [registrationFee, setRegistrationFee] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedQR, setGeneratedQR] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${getApiBaseUrl()}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          title, description, venue, event_type: eventType,
          start_time: startTime, end_time: endTime,
          is_team_event: isTeamEvent, max_team_size: maxTeamSize,
          is_paid: isPaid, registration_fee: isPaid ? parseFloat(registrationFee) || 0 : 0,
          points_map: { "1": 100, "2": 70, "3": 50, "participation": 10 }
        })
      });

      if (!response.ok) throw new Error("Failed to create event");
      
      const data = await response.json();
      setGeneratedQR(data.qr_code);
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <h1>Create Event</h1>
          <p>Add a new event to the system.</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </button>
      </div>

      <div className="panel" style={{ height: 'auto' }}>
        {generatedQR ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: 'var(--color-secondary)', marginBottom: '1rem' }}>Event Created Successfully!</h3>
            <p>Scan this QR code to access the registration form:</p>
            <div style={{ background: 'white', padding: '1rem', display: 'inline-block', borderRadius: '8px', margin: '1rem 0' }}>
              <img src={generatedQR} alt="Form Access QR" style={{ width: '200px', height: '200px' }} />
            </div>
            <br />
            <button className="primary-btn" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
          </div>
        ) : (
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Title</label>
                <input type="text" value={title} onChange={e=>setTitle(e.target.value)} required 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Venue</label>
                <input type="text" value={venue} onChange={e=>setVenue(e.target.value)} required 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label>Description</label>
              <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3}
                style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}></textarea>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Start Time</label>
                <input type="datetime-local" value={startTime} onChange={e=>setStartTime(e.target.value)} required 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white', colorScheme: 'dark' }}/>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>End Time</label>
                <input type="datetime-local" value={endTime} onChange={e=>setEndTime(e.target.value)} required 
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white', colorScheme: 'dark' }}/>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={isTeamEvent} onChange={e=>setIsTeamEvent(e.target.checked)} style={{ width: '18px', height: '18px' }}/>
                Team Event
              </label>
              {isTeamEvent && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label>Max Team Size:</label>
                  <input type="number" min="1" value={maxTeamSize} onChange={e=>setMaxTeamSize(e.target.value)} 
                    style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white', width: '80px' }}/>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={isPaid} onChange={e=>setIsPaid(e.target.checked)} style={{ width: '18px', height: '18px' }}/>
                Paid Event (Requires Fee)
              </label>
              {isPaid && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label>Registration Fee (₹):</label>
                  <input type="number" min="1" step="any" placeholder="Amount (e.g. 200)" value={registrationFee} onChange={e=>setRegistrationFee(e.target.value)} required={isPaid}
                    style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white', width: '160px' }}/>
                </div>
              )}
            </div>

            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
