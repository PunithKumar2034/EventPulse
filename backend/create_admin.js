const { createClient } = require('@supabase/supabase-js');
const { Client } = require('pg');

const supabaseUrl = 'https://pmgszabvajrqnbleveal.supabase.co';
const supabaseAnonKey = 'sb_publishable_NJmhO8wGTDEzosHdxZgEvQ_pgEa86ip';
const dbConnectionString = 'postgresql://postgres.pmgszabvajrqnbleveal:Shreyas%402006@aws-1-ap-south-1.pooler.supabase.com:6543/postgres';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function main() {
  const email = 'admin@gmail.com';
  const password = 'Admin@0987';
  let userId = null;

  console.log(`Checking / Creating auth user for ${email}...`);

  // 1. Try signing up the user via Supabase Auth
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (signUpError) {
    console.log('SignUp notice / message:', signUpError.message);
  } else if (signUpData?.user) {
    userId = signUpData.user.id;
    console.log('✅ Auth user created/retrieved via signUp. ID:', userId);
  }

  // 2. Try signing in to retrieve user ID if user already exists
  if (!userId) {
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      console.log('SignIn check note:', signInError.message);
    } else if (signInData?.user) {
      userId = signInData.user.id;
      console.log('✅ Auth user logged in successfully. ID:', userId);
    }
  }

  // 3. Connect to Database via Postgres pooler to ensure auth.users and public.profiles are in sync
  const pgClient = new Client({
    connectionString: dbConnectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await pgClient.connect();
    console.log('✅ Connected to Supabase DB via Pooler');

    // Query auth.users to find user ID if not obtained yet
    if (!userId) {
      const userRes = await pgClient.query('SELECT id FROM auth.users WHERE email = $1', [email]);
      if (userRes.rows.length > 0) {
        userId = userRes.rows[0].id;
        console.log('Found user ID in auth.users:', userId);
      }
    }

    if (!userId) {
      console.error('❌ Could not obtain user ID for admin@gmail.com');
      process.exit(1);
    }

    // Upsert into profiles with role = 'admin'
    await pgClient.query(`
      INSERT INTO public.profiles (id, full_name, usn, email, role, phone, dept)
      VALUES ($1, 'Admin', 'ADMIN_GMAIL', $2, 'admin', '9999999999', 'CSE')
      ON CONFLICT (id) DO UPDATE SET 
        role = 'admin',
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name;
    `, [userId, email]);

    console.log(`✅ Profile for ${email} updated to role='admin' in public.profiles!`);

    // Verify profile role
    const profRes = await pgClient.query('SELECT id, email, role, full_name FROM public.profiles WHERE email = $1', [email]);
    console.log('Current Profile in DB:', profRes.rows[0]);

  } catch (err) {
    console.error('❌ Database error:', err);
  } finally {
    await pgClient.end();
  }
}

main();
