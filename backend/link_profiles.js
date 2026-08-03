const { Client } = require('pg');

const connectionString = 'postgresql://postgres:xybA6dq00mAzJpJ6@db.eggrcgpginpzarkxqehj.supabase.co:5432/postgres';

async function setupProfiles() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    
    // Get the UUIDs from auth.users
    const authQuery = await client.query(`SELECT id, email FROM auth.users WHERE email IN ('admin@eventpulse.com', 'alice@student.com')`);
    
    const adminUser = authQuery.rows.find(u => u.email === 'admin@eventpulse.com');
    const aliceUser = authQuery.rows.find(u => u.email === 'alice@student.com');

    if (adminUser) {
      await client.query(`
        INSERT INTO public.profiles (id, full_name, usn, email, role, phone, dept) 
        VALUES ($1, 'Admin User', 'ADMIN01', 'admin@eventpulse.com', 'admin', '9999999999', 'CSE')
        ON CONFLICT (id) DO UPDATE SET role = 'admin', email = 'admin@eventpulse.com';
      `, [adminUser.id]);
      console.log('✅ Setup Admin Profile for auth user', adminUser.id);
    }

    if (aliceUser) {
      await client.query(`
        INSERT INTO public.profiles (id, full_name, usn, email, role, phone, dept) 
        VALUES ($1, 'Alice Smith', '1DS20CS001', 'alice@student.com', 'user', '9876543210', 'ISE')
        ON CONFLICT (id) DO UPDATE SET role = 'user', email = 'alice@student.com';
      `, [aliceUser.id]);
      console.log('✅ Setup Alice Profile for auth user', aliceUser.id);
    }

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

setupProfiles();
