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
