const express = require('express');
const router = express.Router();
const supabase = require('../supabase');

// GET /api/leaderboard
// Optional query ?event_id=...
router.get('/', async (req, res) => {
  try {
    const { event_id } = req.query;

    if (event_id) {
      // Per-event leaderboard (manual query since it's simple)
      const { data, error } = await supabase
        .from('results')
        .select(`
          points_awarded,
          position,
          registrations!inner (
            team_name,
            profiles ( full_name )
          )
        `)
        .eq('event_id', event_id)
        .order('points_awarded', { ascending: false });

      if (error) throw error;
      
      const formatted = data.map(item => ({
        participant: item.registrations.team_name || item.registrations.profiles.full_name,
        points: item.points_awarded,
        position: item.position
      }));
      
      res.json(formatted);
    } else {
      // Overall leaderboard using the view we created in Phase 0
      const { data, error } = await supabase
        .from('leaderboard_overall')
        .select('*')
        .order('total_points', { ascending: false });

      if (error) throw error;
      
      res.json(data.map(item => ({
        participant: item.participant,
        points: item.total_points
      })));
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
