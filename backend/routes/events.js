const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const QRCode = require('qrcode');
const { verifyUser, requireAdmin } = require('../middleware');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'; // Vite default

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

    const ticketsWithQR = await Promise.all(registrations.map(async (reg) => {
      const ticketPayload = JSON.stringify({ token: reg.checkin_token });
      const qrDataUrl = await QRCode.toDataURL(ticketPayload);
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
    const { title, description, venue, event_type, start_time, end_time, is_team_event, max_team_size, points_map } = req.body;
    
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
        points_map,
        created_by: req.user.id
      }])
      .select()
      .single();

    if (error) throw error;

    // Generate Form Access QR
    const registerUrl = `${FRONTEND_URL}/events/${event.id}/register`;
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
    const { team_name, members } = req.body; // members is array of {name, usn, phone} for team events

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

    // Create registration
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .insert([{
        event_id: eventId,
        user_id: req.user.id,
        team_name: event.is_team_event ? team_name : null,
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

    // Generate Ticket QR from checkin_token
    const ticketPayload = JSON.stringify({ token: registration.checkin_token });
    const qrDataUrl = await QRCode.toDataURL(ticketPayload);

    res.status(201).json({ ...registration, qr_code: qrDataUrl });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
