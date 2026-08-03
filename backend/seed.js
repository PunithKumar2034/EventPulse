require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log('Seeding data...');

  try {
    // 1. Seed Profiles
    const { data: profiles, error: pErr } = await supabase.from('profiles').upsert([
      { id: '11111111-1111-1111-1111-111111111111', full_name: 'Admin User', usn: 'ADMIN01', email: 'admin@eventpulse.com', phone: '9999999999', dept: 'CSE', role: 'admin' },
      { id: '22222222-2222-2222-2222-222222222222', full_name: 'Alice Smith', usn: '1DS20CS001', email: 'alice@student.com', phone: '9876543210', dept: 'ISE', role: 'user' },
      { id: '33333333-3333-3333-3333-333333333333', full_name: 'Bob Jones', usn: '1DS20CS002', email: 'bob@student.com', phone: '9876543211', dept: 'ECE', role: 'user' },
      { id: '44444444-4444-4444-4444-444444444444', full_name: 'Charlie Brown', usn: '1DS20CS003', email: 'charlie@student.com', phone: '9876543212', dept: 'MECH', role: 'user' }
    ]);
    if (pErr) throw pErr;
    console.log('✅ Profiles seeded');

    // 2. Seed Events
    const { data: events, error: eErr } = await supabase.from('events').upsert([
      { 
        id: 'aaaa1111-aaaa-1111-aaaa-111111111111', title: 'Tech Symposium 2026', description: 'Annual CSE Technical Symposium featuring keynote speakers.', venue: 'Main Auditorium', event_type: 'scheduled', 
        start_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), end_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000).toISOString(), 
        is_team_event: false, max_team_size: 1, points_map: { "participation": 10 }, created_by: '11111111-1111-1111-1111-111111111111' 
      },
      { 
        id: 'bbbb2222-bbbb-2222-bbbb-222222222222', title: 'Hackathon: Code Red', description: '24-hour hackathon focused on building solutions for social impact.', venue: 'Lab Block 3', event_type: 'competition', 
        start_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), end_time: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(), 
        is_team_event: true, max_team_size: 4, points_map: { "1": 100, "2": 70, "3": 50, "participation": 20 }, created_by: '11111111-1111-1111-1111-111111111111' 
      },
      { 
        id: 'cccc3333-cccc-3333-cccc-333333333333', title: 'Cultural Fest: Rangoli', description: 'Inter-departmental Rangoli competition.', venue: 'Quadrangle', event_type: 'competition', 
        start_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), end_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(), 
        is_team_event: false, max_team_size: 1, points_map: { "1": 50, "2": 30, "3": 15, "participation": 5 }, created_by: '11111111-1111-1111-1111-111111111111' 
      }
    ]);
    if (eErr) throw eErr;
    console.log('✅ Events seeded');

    // 3. Seed Registrations
    const { data: registrations, error: rErr } = await supabase.from('registrations').upsert([
      { id: 'dddd4444-dddd-4444-dddd-444444444444', event_id: 'aaaa1111-aaaa-1111-aaaa-111111111111', user_id: '22222222-2222-2222-2222-222222222222', checked_in: true, checked_in_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
      { id: 'eeee5555-eeee-5555-eeee-555555555555', event_id: 'aaaa1111-aaaa-1111-aaaa-111111111111', user_id: '33333333-3333-3333-3333-333333333333', checked_in: false },
      { id: 'ffff6666-ffff-6666-ffff-666666666666', event_id: 'bbbb2222-bbbb-2222-bbbb-222222222222', user_id: '22222222-2222-2222-2222-222222222222', team_name: 'Code Wizards', checked_in: false },
      { id: 'gggg7777-gggg-7777-gggg-777777777777', event_id: 'cccc3333-cccc-3333-cccc-333333333333', user_id: '44444444-4444-4444-4444-444444444444', checked_in: true, checked_in_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() }
    ]);
    if (rErr) throw rErr;
    console.log('✅ Registrations seeded');

    // 4. Seed Results (Cultural Fest)
    const { data: results, error: resErr } = await supabase.from('results').upsert([
      { id: 'hhhh8888-hhhh-8888-hhhh-888888888888', event_id: 'cccc3333-cccc-3333-cccc-333333333333', registration_id: 'gggg7777-gggg-7777-gggg-777777777777', position: 1, points_awarded: 50, is_winner: true }
    ]);
    if (resErr) throw resErr;
    console.log('✅ Results seeded');

    console.log('🎉 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
  }
}

seed();
