const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const { verifyUser, requireAdmin } = require('../middleware');

// GET /api/stats
router.get('/', verifyUser, requireAdmin, async (req, res) => {
  try {
    // Total Events
    const { count: totalEvents, error: eventsErr } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true });

    // Total Registrations
    const { count: totalRegs, error: regsErr } = await supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true });

    // Total Checked-In
    const { count: checkedIn, error: checkinErr } = await supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .eq('checked_in', true);

    if (eventsErr || regsErr || checkinErr) throw new Error("Error fetching stats");

    const checkedInPercentage = totalRegs > 0 ? Math.round((checkedIn / totalRegs) * 100) : 0;

    res.json({
      totalEvents: totalEvents || 0,
      totalRegistrations: totalRegs || 0,
      checkedInPercentage
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
