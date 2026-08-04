const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const connectionString = 'postgresql://postgres.pmgszabvajrqnbleveal:Shreyas%402006@aws-1-ap-south-1.pooler.supabase.com:6543/postgres';

async function run() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('✅ Connected to Supabase Postgres database via pooler');

    const schemaPath = path.join(__dirname, '..', 'supabase_schema.sql');
    const seedPath = path.join(__dirname, '..', 'seed_data.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('⏳ Executing schema...');
    await client.query(schemaSql);
    console.log('✅ Schema created successfully');

    console.log('⏳ Executing seed data...');
    await client.query(seedSql);
    console.log('✅ Seed data inserted successfully');

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

run();
