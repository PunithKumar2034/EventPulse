require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTestUsers() {
  console.log('Creating auth users...');

  const usersToCreate = [
    { email: 'admin@eventpulse.com', password: 'Password123!', full_name: 'Admin User', role: 'admin' },
    { email: 'alice@student.com', password: 'Password123!', full_name: 'Alice Smith', role: 'user' }
  ];

  for (const u of usersToCreate) {
    // 1. Create User in Auth
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.full_name }
    });

    if (authErr) {
      console.log(`Failed to create ${u.email}:`, authErr.message);
      continue;
    }

    console.log(`✅ Created auth user ${u.email} (ID: ${authData.user.id})`);

    // 2. Wait a moment for the trigger to fire
    await new Promise(resolve => setTimeout(resolve, 500));

    // 3. Update the Profile Role (Trigger already created the profile)
    const { error: profErr } = await supabase
      .from('profiles')
      .update({ role: u.role, usn: u.role === 'admin' ? 'ADMIN01' : '1DS20CS001', phone: '9999999999', dept: 'CSE' })
      .eq('id', authData.user.id);

    if (profErr) {
      console.log(`Failed to update profile for ${u.email}:`, profErr.message);
    } else {
      console.log(`✅ Updated profile for ${u.email} with role: ${u.role}`);
    }
  }
}

createTestUsers();
