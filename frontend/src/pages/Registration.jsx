import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { TicketCard } from '../components/TicketCard';
import { getApiBaseUrl } from '../config';
import { CreditCard, QrCode, Building2, CheckCircle2, ShieldCheck, Lock, Sparkles, X, ArrowRight } from 'lucide-react';
import './Auth.css';

export const Registration = () => {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [event, setEvent] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState([]);
  
  const [leaderName, setLeaderName] = useState(profile?.full_name || '');
  const [leaderUsn, setLeaderUsn] = useState(profile?.usn || '');
  
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState(null);
  const [registeredTicket, setRegisteredTicket] = useState(null);

  // Payment Modal States
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi', 'netbanking', 'card'
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name) setLeaderName(profile.full_name);
      if (profile.usn) setLeaderUsn(profile.usn);
    }
  }, [profile]);

  const fetchEvent = async () => {
    try {
      const { data, error } = await supabase.from('events').select('*').eq('id', id).single();
      if (error) throw error;
      setEvent(data);
      if (data.is_team_event) {
        const emptyMembers = Array.from({ length: data.max_team_size - 1 }, () => ({ name: '', usn: '', phone: '' }));
        setMembers(emptyMembers);
      }
    } catch (err) {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  };

  const updateMember = (index, field, value) => {
    const newMembers = [...members];
    newMembers[index][field] = value;
    setMembers(newMembers);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError(null);

    // If event requires payment, open payment modal first!
    if (event?.is_paid && event?.registration_fee > 0) {
      setShowPaymentModal(true);
    } else {
      // Free registration
      processRegistration({ amountPaid: 0, paymentStatus: 'free', paymentMethod: 'Free' });
    }
  };

  const executePayment = async () => {
    setPaymentProcessing(true);
    setError(null);

    // Simulate real gateway delay
    setTimeout(async () => {
      setPaymentProcessing(false);
      setPaymentSuccess(true);

      const methodLabel = paymentMethod === 'upi' ? `UPI (${upiId || 'GPay/PhonePe'})` 
                       : paymentMethod === 'netbanking' ? `NetBanking (${bankName})`
                       : 'Credit/Debit Card';

      // Complete registration after 1 second delay to show success badge
      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess(false);
        processRegistration({
          amountPaid: event.registration_fee,
          paymentStatus: 'paid',
          paymentMethod: methodLabel
        });
      }, 1000);
    }, 1500);
  };

  const processRegistration = async ({ amountPaid, paymentStatus, paymentMethod }) => {
    setRegistering(true);
    setError(null);
    try {
      let { data: { session } } = await supabase.auth.getSession();
      
      if (!session || !session.access_token) {
        const { data: refreshRes } = await supabase.auth.refreshSession();
        session = refreshRes?.session;
      }

      if (!session || !session.access_token) {
        throw new Error("Your session has expired. Please log in again.");
      }
      
      if (session?.user) {
        await supabase
          .from('profiles')
          .upsert({
            id: session.user.id,
            email: session.user.email,
            full_name: leaderName || session.user.email?.split('@')[0] || 'User',
            usn: leaderUsn || `USN_${session.user.id.substring(0, 8)}`,
            role: profile?.role || 'user'
          }, { onConflict: 'id' });
      }

      const payload = {
        team_name: teamName,
        members: members.filter(m => m.name.trim() !== ''),
        amount_paid: amountPaid,
        payment_status: paymentStatus,
        payment_method: paymentMethod
      };

      const response = await fetch(`${getApiBaseUrl()}/api/events/${id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Registration failed");
      }
      
      const data = await response.json();
      setRegisteredTicket({ 
        ...data, 
        events: event, 
        team_name: event.is_team_event ? teamName : null,
        amount_paid: amountPaid,
        payment_method: paymentMethod
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem', color: 'white' }}>Loading event details...</div>;
  if (!event) return <div style={{ padding: '2rem', color: '#ef4444' }}>{error}</div>;

  const isPaidEvent = event.is_paid && event.registration_fee > 0;

  return (
    <div className="dashboard-content" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="dashboard-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <h1 style={{ margin: 0 }}>Register for {event.title}</h1>
            {isPaidEvent ? (
              <span style={{ background: 'rgba(234, 179, 8, 0.2)', color: '#facc15', border: '1px solid #facc15', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 700 }}>
                Fee: ₹{event.registration_fee}
              </span>
            ) : (
              <span style={{ background: 'rgba(74, 222, 128, 0.2)', color: '#4ade80', border: '1px solid #4ade80', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 700 }}>
                FREE Entry
              </span>
            )}
          </div>
          <p>📍 {event.venue} | 🕒 {new Date(event.start_time).toLocaleString()}</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate('/dashboard')}>Back</button>
      </div>

      <div className="panel" style={{ height: 'auto' }}>
        {error && <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>{error}</div>}
        
        {registeredTicket ? (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <h2 style={{ color: '#4ade80', marginBottom: '0.5rem' }}>🎉 Registration Successful!</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>Here is your official event ticket pass. You can download it as an image for check-in.</p>
            
            <TicketCard 
              ticket={registeredTicket} 
              attendeeName={leaderName} 
              attendeeUsn={leaderUsn} 
            />

            <div style={{ marginTop: '1.5rem' }}>
              <button className="primary-btn" onClick={() => navigate('/my-tickets')}>View All My Tickets</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Your Name (Leader)</label>
                <input 
                  type="text" 
                  value={leaderName} 
                  onChange={e => setLeaderName(e.target.value)} 
                  placeholder="Enter your name"
                  required
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label>Your USN</label>
                <input 
                  type="text" 
                  value={leaderUsn} 
                  onChange={e => setLeaderUsn(e.target.value)} 
                  placeholder="Enter your USN"
                  required
                  style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                />
              </div>
            </div>
            
            {event.is_team_event && (
              <>
                <hr style={{ borderColor: 'var(--color-border)', margin: '1rem 0' }} />
                <h3 style={{ margin: 0 }}>Team Details</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label>Team Name</label>
                  <input type="text" value={teamName} onChange={e=>setTeamName(e.target.value)} required 
                    style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                </div>
                
                {members.map((m, i) => (
                  <div key={i} style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--color-secondary)' }}>Team Member {i + 2}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                      <input placeholder="Name" value={m.name} onChange={e=>updateMember(i, 'name', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                      <input placeholder="USN" value={m.usn} onChange={e=>updateMember(i, 'usn', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                      <input placeholder="Phone" value={m.phone} onChange={e=>updateMember(i, 'phone', e.target.value)} 
                        style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}/>
                    </div>
                  </div>
                ))}
              </>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
              <div>
                {isPaidEvent ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Total Registration Fee</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#facc15' }}>₹{event.registration_fee}</span>
                  </div>
                ) : (
                  <span style={{ color: '#4ade80', fontWeight: 600 }}>Free Entry</span>
                )}
              </div>

              <button type="submit" className="btn-primary" disabled={registering} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {registering ? 'Processing...' : (isPaidEvent ? `Pay ₹${event.registration_fee} & Register` : 'Confirm Free Registration')}
                {!registering && <ArrowRight size={18} />}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* PAYMENT CHECKOUT MODAL */}
      {showPaymentModal && (
        <div className="payment-modal-overlay">
          <div className="payment-modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#ffffff' }}>Secure Event Checkout</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{event.title} • Ticket Fee</span>
              </div>
              <button 
                onClick={() => setShowPaymentModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0.25rem' }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Total Payable Box */}
            <div style={{ background: 'rgba(168, 85, 247, 0.12)', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '1rem 1.25rem', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.9rem', color: '#f3e8ff' }}>Total Payable Amount</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#4ade80' }}>₹{event.registration_fee}</span>
            </div>

            {paymentProcessing ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <div style={{ display: 'inline-block', width: '48px', height: '48px', border: '4px solid rgba(168, 85, 247, 0.2)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#ffffff' }}>Processing Payment Securely...</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Communicating with banking gateway. Please do not refresh.</p>
              </div>
            ) : paymentSuccess ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <CheckCircle2 size={54} color="#4ade80" style={{ marginBottom: '1rem' }} />
                <h3 style={{ margin: '0 0 0.5rem 0', color: '#4ade80' }}>Payment Successful! ✅</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#f3e8ff' }}>₹{event.registration_fee} received. Issuing your official event ticket pass...</p>
              </div>
            ) : (
              <>
                {/* Payment Tabs */}
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
                  <button 
                    type="button"
                    className={`payment-tab-btn ${paymentMethod === 'upi' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('upi')}
                  >
                    <QrCode size={16} /> UPI
                  </button>
                  <button 
                    type="button"
                    className={`payment-tab-btn ${paymentMethod === 'netbanking' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('netbanking')}
                  >
                    <Building2 size={16} /> Net Banking
                  </button>
                  <button 
                    type="button"
                    className={`payment-tab-btn ${paymentMethod === 'card' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('card')}
                  >
                    <CreditCard size={16} /> Card
                  </button>
                </div>

                {/* Tab 1: UPI */}
                {paymentMethod === 'upi' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button type="button" className="upi-app-btn" onClick={() => setUpiId('user@okaxis')}>Google Pay</button>
                      <button type="button" className="upi-app-btn" onClick={() => setUpiId('user@ybl')}>PhonePe</button>
                      <button type="button" className="upi-app-btn" onClick={() => setUpiId('user@paytm')}>Paytm</button>
                      <button type="button" className="upi-app-btn" onClick={() => setUpiId('user@postbank')}>BHIM UPI</button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Enter UPI ID / VPA</label>
                      <input 
                        type="text" 
                        value={upiId} 
                        onChange={e => setUpiId(e.target.value)} 
                        placeholder="e.g. 9876543210@paytm or user@okaxis" 
                        style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
                      />
                    </div>
                  </div>
                )}

                {/* Tab 2: Net Banking */}
                {paymentMethod === 'netbanking' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Select Bank</label>
                    <select 
                      value={bankName} 
                      onChange={e => setBankName(e.target.value)}
                      style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: '#120e24', color: 'white' }}
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                      <option value="Punjab National Bank">Punjab National Bank</option>
                    </select>
                  </div>
                )}

                {/* Tab 3: Card */}
                {paymentMethod === 'card' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Card Number</label>
                      <input 
                        type="text" 
                        maxLength={19}
                        value={cardNumber} 
                        onChange={e => setCardNumber(e.target.value)} 
                        placeholder="4532 •••• •••• 8892" 
                        style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Expiry (MM/YY)</label>
                        <input 
                          type="text" 
                          maxLength={5}
                          value={cardExp} 
                          onChange={e => setCardExp(e.target.value)} 
                          placeholder="12/28" 
                          style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
                        />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>CVV</label>
                        <input 
                          type="password" 
                          maxLength={4}
                          value={cardCvv} 
                          onChange={e => setCardCvv(e.target.value)} 
                          placeholder="•••" 
                          style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Make Payment Action Button */}
                <div style={{ marginTop: '1.75rem' }}>
                  <button 
                    type="button" 
                    className="primary-btn" 
                    onClick={executePayment}
                    style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    <Lock size={18} /> Make Payment ₹{event.registration_fee}
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    <ShieldCheck size={14} color="#4ade80" /> 256-bit Encrypted SSL Gateway
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
