const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const { verifyUser, requireAdmin } = require('../middleware');

// POST /api/checkin
// Admin scans ticket QR and checks in the user
router.post('/', verifyUser, requireAdmin, async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: 'Check-in token is required' });
    }

    // 1. Find registration by token
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .select(`
        *,
        events ( title )
      `)
      .eq('checkin_token', token)
      .single();

    if (regError || !registration) {
      return res.status(404).json({ error: 'Invalid Ticket QR' });
    }

    if (registration.checked_in) {
      return res.status(400).json({ 
        error: 'Already checked in', 
        details: { checked_in_at: registration.checked_in_at } 
      });
    }

    // 2. Mark as checked in
    const { data: updatedReg, error: updateError } = await supabase
      .from('registrations')
      .update({ 
        checked_in: true, 
        checked_in_at: new Date().toISOString() 
      })
      .eq('id', registration.id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({ 
      success: true, 
      message: `Successfully checked in for ${registration.events.title}`,
      registration: updatedReg
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
