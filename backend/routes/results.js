const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const { verifyUser, requireAdmin } = require('../middleware');

// POST /api/results
// Admin enters results for an event
router.post('/', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { event_id, registration_id, position, points_awarded, is_winner } = req.body;
    
    // Check if result already exists for this registration
    const { data: existing, error: fetchError } = await supabase
      .from('results')
      .select('id')
      .eq('event_id', event_id)
      .eq('registration_id', registration_id)
      .single();

    // Insert result notification
    try {
      const { data: reg } = await supabase.from('registrations').select('user_id, events(title)').eq('id', registration_id).single();
      if (reg?.user_id) {
        const posStr = position ? `Rank #${position}` : 'Standings updated';
        await supabase.from('notifications').insert([{
          user_id: reg.user_id,
          registration_id: registration_id,
          type: 'result',
          message: `🏆 Results Announced for "${reg.events?.title || 'Event'}"! ${posStr} (${points_awarded || 0} pts).`,
          sent: true,
          read: false
        }]);
      }
    } catch (nErr) {
      console.error("Result notification error:", nErr);
    }

    if (existing) {
      // Update existing
      const { data: updatedResult, error: updateError } = await supabase
        .from('results')
        .update({ position, points_awarded, is_winner })
        .eq('id', existing.id)
        .select()
        .single();
      
      if (updateError) throw updateError;
      return res.json(updatedResult);
    }

    // Insert new
    const { data: newResult, error: insertError } = await supabase
      .from('results')
      .insert([{
        event_id,
        registration_id,
        position,
        points_awarded,
        is_winner
      }])
      .select()
      .single();

    if (insertError) throw insertError;
    res.status(201).json(newResult);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/results/announce-winners
// Admin broadcasts event winner announcements to ALL users via system notification
router.post('/announce-winners', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { event_id, custom_message } = req.body;

    if (!event_id) {
      return res.status(400).json({ error: 'event_id is required' });
    }

    // Fetch event title
    const { data: event, error: eventErr } = await supabase
      .from('events')
      .select('title')
      .eq('id', event_id)
      .single();

    if (eventErr || !event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Fetch top results for this event
    const { data: results, error: resultsErr } = await supabase
      .from('results')
      .select('position, points_awarded, registration_id, registrations(id, user_id, team_name, profiles(full_name))')
      .eq('event_id', event_id)
      .order('position', { ascending: true });

    if (resultsErr) throw resultsErr;

    if (!results || results.length === 0) {
      return res.status(400).json({ error: 'No scores or results found for this event. Please save results first.' });
    }

    // Extract top 3 winners
    const pos1 = results.find(r => r.position === 1);
    const pos2 = results.find(r => r.position === 2);
    const pos3 = results.find(r => r.position === 3);

    const name1 = pos1 ? (pos1.registrations?.team_name || pos1.registrations?.profiles?.full_name || 'Champion') : 'TBA';
    const name2 = pos2 ? (pos2.registrations?.team_name || pos2.registrations?.profiles?.full_name || 'Runner Up') : null;
    const name3 = pos3 ? (pos3.registrations?.team_name || pos3.registrations?.profiles?.full_name || '2nd Runner Up') : null;

    let announceText = `🏆 WINNERS ANNOUNCED for "${event.title}"! 🥇 1st: ${name1}`;
    if (name2) announceText += ` | 🥈 2nd: ${name2}`;
    if (name3) announceText += ` | 🥉 3rd: ${name3}`;
    if (custom_message && custom_message.trim()) {
      announceText += ` — Note: ${custom_message.trim()}`;
    }

    // 1. Broadcast notification to ALL users (user_id = null)
    await supabase.from('notifications').insert([{
      type: 'result',
      message: announceText,
      sent: true,
      read: false
    }]);

    // 2. Direct notifications to top winners
    for (const r of results) {
      if (r.registrations?.user_id && r.position <= 3) {
        const medal = r.position === 1 ? '🥇 1st Place Champion' : r.position === 2 ? '🥈 2nd Place' : '🥉 3rd Place';
        await supabase.from('notifications').insert([{
          user_id: r.registrations.user_id,
          registration_id: r.registration_id,
          type: 'result',
          message: `🎉 CONGRATULATIONS! You won ${medal} in "${event.title}"! (${r.points_awarded || 0} pts)`,
          sent: true,
          read: false
        }]);
      }
    }

    console.log(`[Winner Announcement] Broadcasted winner announcement for event "${event.title}"`);

    res.json({
      success: true,
      message: `Winner announcement for "${event.title}" has been broadcasted to all users!`,
      winners: { 1: name1, 2: name2, 3: name3 }
    });

  } catch (error) {
    console.error("Announce winners error:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/results/event/:eventId
// Fetch results entered for an event so admin can see what they've already scored
router.get('/event/:eventId', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('results')
      .select('*, registrations(team_name, profiles(full_name))')
      .eq('event_id', req.params.eventId);
      
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
