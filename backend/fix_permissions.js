const { Client } = require('pg');

const connectionString = 'postgresql://postgres.pmgszabvajrqnbleveal:Shreyas%402006@aws-1-ap-south-1.pooler.supabase.com:6543/postgres';

async function fix() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('Connected to Postgres...');

    const sql = `
      GRANT USAGE ON SCHEMA public TO anon, authenticated;
      GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
      GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

      ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
      ALTER TABLE events DISABLE ROW LEVEL SECURITY;
      ALTER TABLE registrations DISABLE ROW LEVEL SECURITY;
      ALTER TABLE team_members DISABLE ROW LEVEL SECURITY;
      ALTER TABLE results DISABLE ROW LEVEL SECURITY;
      ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;
    `;

    await client.query(sql);
    console.log('✅ Permissions granted and RLS disabled for API access');
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await client.end();
  }
}

fix();
