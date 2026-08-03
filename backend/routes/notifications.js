const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const { verifyUser, requireAdmin } = require('../middleware');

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

    // In a real app with Resend/Nodemailer, we would loop over `registrations`
    // and send an email to `reg.profiles.email`.
    // For this demo, we'll log it and insert a record into the notifications table.
    
    const notificationsToInsert = registrations.map(reg => ({
      registration_id: reg.id,
      type: 'reminder',
      message: 'Reminder: Your event is coming up soon!',
      sent: true,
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
