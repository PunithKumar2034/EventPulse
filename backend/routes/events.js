const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const QRCode = require('qrcode');
const { verifyUser, requireAdmin } = require('../middleware');

const os = require('os');

const getNetworkFrontendUrl = (req) => {
  if (process.env.FRONTEND_URL && !process.env.FRONTEND_URL.includes('localhost') && !process.env.FRONTEND_URL.includes('127.0.0.1')) {
    return process.env.FRONTEND_URL.replace(/\/$/, '');
  }

  const origin = req ? (req.get('origin') || req.get('referer')) : null;
  if (origin) {
    const cleanOrigin = origin.replace(/\/$/, '');
    if (!cleanOrigin.includes('localhost') && !cleanOrigin.includes('127.0.0.1')) {
      return cleanOrigin;
    }
  }

  // Detect server's LAN IPv4 address so mobile phones scanning QR code can connect over Wi-Fi
  const interfaces = os.networkInterfaces();
  let lanIp = 'localhost';
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        lanIp = iface.address;
        break;
      }
    }
  }

  return `http://${lanIp}:5173`;
};

// GET /api/events
// Public/Authenticated route to get all events
router.get('/', async (req, res) => {
  try {
    const { data: events, error } = await supabase
      .from('events')
      .select(`
        *,
        created_by ( full_name )
      `)
      .order('start_time', { ascending: true });

    if (error) throw error;
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/events/my/tickets
router.get('/my/tickets', verifyUser, async (req, res) => {
  try {
    const { data: registrations, error } = await supabase
      .from('registrations')
      .select(`
        *,
        events ( title, venue, start_time )
      `)
      .eq('user_id', req.user.id);

    if (error) throw error;

    const frontendBase = getNetworkFrontendUrl(req);
    const ticketsWithQR = await Promise.all(registrations.map(async (reg) => {
      const ticketUrl = `${frontendBase}/verify-ticket?token=${reg.checkin_token}`;
      const qrDataUrl = await QRCode.toDataURL(ticketUrl);
      return { ...reg, qr_code: qrDataUrl };
    }));

    res.json(ticketsWithQR);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/events/:id/registrations (Admin Only)
router.get('/:id/registrations', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('registrations')
      .select(`
        id,
        team_name,
        checked_in,
        profiles ( full_name, usn ),
        results ( position, points_awarded )
      `)
      .eq('event_id', req.params.id);

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  try {
    const { data: event, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/events (Admin Only)
// Create an event and generate Form Access QR
router.post('/', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { title, description, venue, event_type, start_time, end_time, is_team_event, max_team_size, is_paid, registration_fee, points_map } = req.body;
    
    // Insert into Supabase
    const { data: event, error } = await supabase
      .from('events')
      .insert([{
        title,
        description,
        venue,
        event_type,
        start_time,
        end_time,
        is_team_event,
        max_team_size,
        is_paid: Boolean(is_paid),
        registration_fee: is_paid ? (parseFloat(registration_fee) || 0) : 0,
        points_map,
        created_by: req.user.id
      }])
      .select()
      .single();

    if (error) throw error;

    // Insert system-wide notification for new event creation
    try {
      await supabase.from('notifications').insert([{
        type: 'event_created',
        message: `🎉 New Event Published: "${event.title}" at ${event.venue || 'Main Venue'}!`,
        sent: true,
        read: false
      }]);
    } catch (notifErr) {
      console.error("Failed to insert event creation notification:", notifErr);
    }

    // Generate Form Access QR with LAN-accessible URL for mobile scanning
    const frontendBase = getNetworkFrontendUrl(req);
    const registerUrl = `${frontendBase}/events/${event.id}/register`;
    const qrDataUrl = await QRCode.toDataURL(registerUrl);

    res.status(201).json({ ...event, qr_code: qrDataUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/events/:id/register
// User registers for an event
router.post('/:id/register', verifyUser, async (req, res) => {
  try {
    const eventId = req.params.id;
    const { team_name, members, amount_paid, payment_status, payment_method } = req.body; // members is array of {name, usn, phone} for team events

    // Check if event exists
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single();

    if (eventError || !event) return res.status(404).json({ error: 'Event not found' });

    // Check if already registered
    const { data: existingReg } = await supabase
      .from('registrations')
      .select('*')
      .eq('event_id', eventId)
      .eq('user_id', req.user.id)
      .single();
      
    if (existingReg) {
      return res.status(400).json({ error: 'Already registered for this event' });
    }

    // Ensure user profile exists in public.profiles before inserting registration
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', req.user.id)
      .maybeSingle();

    if (!existingProfile) {
      const userEmail = req.user.email || '';
      const defaultName = req.user.user_metadata?.full_name || (userEmail ? userEmail.split('@')[0] : 'User');
      const defaultUsn = req.user.user_metadata?.usn || `USN_${req.user.id.substring(0, 8)}`;

      const { error: profileInsErr } = await supabase
        .from('profiles')
        .upsert([{
          id: req.user.id,
          email: userEmail,
          full_name: defaultName,
          usn: defaultUsn,
          role: 'user'
        }], { onConflict: 'id' });

      if (profileInsErr) {
        console.error("Profile auto-creation error during registration:", profileInsErr);
      }
    }

    const isPaidEvent = event.is_paid && event.registration_fee > 0;
    const finalAmount = isPaidEvent ? (parseFloat(amount_paid) || event.registration_fee) : 0;
    const finalStatus = isPaidEvent ? (payment_status || 'paid') : 'free';
    const finalMethod = isPaidEvent ? (payment_method || 'UPI') : 'Free';

    // Create registration
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .insert([{
        event_id: eventId,
        user_id: req.user.id,
        team_name: event.is_team_event ? team_name : null,
        amount_paid: finalAmount,
        payment_status: finalStatus,
        payment_method: finalMethod
      }])
      .select()
      .single();

    if (regError) throw regError;

    // Insert team members if team event
    if (event.is_team_event && members && members.length > 0) {
      const teamMembers = members.map(m => ({
        registration_id: registration.id,
        name: m.name,
        usn: m.usn,
        phone: m.phone
      }));
      const { error: teamError } = await supabase
        .from('team_members')
        .insert(teamMembers);
        
      if (teamError) console.error("Team members insert error:", teamError);
    }

    // Insert notification for user registration
    try {
      await supabase.from('notifications').insert([{
        user_id: req.user.id,
        registration_id: registration.id,
        type: 'registration',
        message: `🎟️ Registration Confirmed for "${event.title}"! Your ticket pass is ready.`,
        sent: true,
        read: false
      }]);
    } catch (notifErr) {
      console.error("Failed to insert registration notification:", notifErr);
    }

    // Generate Ticket QR with LAN verification URL
    const frontendBase = getNetworkFrontendUrl(req);
    const ticketUrl = `${frontendBase}/verify-ticket?token=${registration.checkin_token}`;
    const qrDataUrl = await QRCode.toDataURL(ticketUrl);

    res.status(201).json({ ...registration, qr_code: qrDataUrl });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
