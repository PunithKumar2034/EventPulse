const { Client } = require('pg');

const connectionString = 'postgresql://postgres:xybA6dq00mAzJpJ6@db.eggrcgpginpzarkxqehj.supabase.co:5432/postgres';

async function checkRLS() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    
    const { rows } = await client.query(`
      SELECT relname, relrowsecurity 
      FROM pg_class 
      WHERE relnamespace = 'public'::regnamespace AND relkind = 'r';
    `);
    
    console.log(rows);

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

checkRLS();
