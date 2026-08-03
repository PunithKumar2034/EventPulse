const { Client } = require('pg');

const connectionString = 'postgresql://postgres:xybA6dq00mAzJpJ6@db.eggrcgpginpzarkxqehj.supabase.co:5432/postgres';

async function fixPermissions() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('✅ Connected to Postgres database');

    const grantSql = `
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
      GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
      GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;
    `;

    console.log('⏳ Executing grants...');
    await client.query(grantSql);
    console.log('✅ Permissions granted successfully');

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

fixPermissions();
