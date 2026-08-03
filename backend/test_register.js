require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testRegister() {
  try {
    // 1. Get Alice's auth token by logging in
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: 'admin@eventpulse.com',
      password: 'Password123!'
    });
    
    if (authErr) {
      console.log('Login failed:', authErr);
      return;
    }
    console.log('Logged in as Admin');

    // 2. Hit the backend endpoint
    console.log('Hitting register endpoint for event: aaaa1111-aaaa-1111-aaaa-111111111111');
    const res = await fetch(`http://localhost:5000/api/events/aaaa1111-aaaa-1111-aaaa-111111111111/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.session.access_token}`
      },
      body: JSON.stringify({
        team_name: null,
        members: []
      })
    });

    const data = await res.json();
    console.log('Response Status:', res.status);
    console.log('Response Data:', data);
  } catch (e) {
    console.error('Test error:', e);
  }
}

testRegister();
