const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const { verifyUser, requireAdmin } = require('../middleware');

// GET /api/notifications
// Fetch all notifications relevant to the authenticated user
router.get('/', verifyUser, async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch notifications directed to user OR general event_created notifications
    const { data: notifications, error } = await supabase
      .from('notifications')
      .select('*')
      .or(`user_id.eq.${userId},user_id.is.null`)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;
    res.json(notifications || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/notifications/read-all
// Mark all notifications for the user as read
router.put('/read-all', verifyUser, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .or(`user_id.eq.${userId},user_id.is.null`);

    if (error) throw error;
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/notifications/:id/read
// Mark a specific notification as read
router.put('/:id/read', verifyUser, async (req, res) => {
  try {
    const { id } = req.params;
    
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    if (error) throw error;
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/notifications/remind/:eventId
// Admin triggers a manual reminder for all registrants of an event
router.post('/remind/:eventId', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { eventId } = req.params;

    // Fetch all registrations for this event to simulate sending emails
    const { data: registrations, error: fetchErr } = await supabase
      .from('registrations')
      .select('id, user_id, profiles(email, full_name)')
      .eq('event_id', eventId);

    if (fetchErr) throw fetchErr;

    if (!registrations || registrations.length === 0) {
      return res.status(400).json({ error: 'No registrants found for this event' });
    }

    const notificationsToInsert = registrations.map(reg => ({
      registration_id: reg.id,
      user_id: reg.user_id,
      type: 'reminder',
      message: '🔔 Reminder: Your registered event is coming up soon!',
      sent: true,
      read: false,
      sent_at: new Date().toISOString()
    }));

    const { error: insertErr } = await supabase
      .from('notifications')
      .insert(notificationsToInsert);

    if (insertErr) throw insertErr;

    console.log(`[Notification Service] Sent reminders to ${registrations.length} participants for event ${eventId}`);

    res.json({ success: true, message: `Reminders successfully sent to ${registrations.length} participants.` });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
