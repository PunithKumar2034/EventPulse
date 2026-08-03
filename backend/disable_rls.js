const { Client } = require('pg');

const connectionString = 'postgresql://postgres:xybA6dq00mAzJpJ6@db.eggrcgpginpzarkxqehj.supabase.co:5432/postgres';

async function disableRLS() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    
    console.log('⏳ Disabling RLS on all tables...');
    
    await client.query(`
      ALTER TABLE public.events DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.registrations DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.team_members DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.results DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
    `);
    
    console.log('✅ RLS disabled successfully on all tables!');

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

disableRLS();
