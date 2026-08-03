const { Client } = require('pg');

const connectionString = 'postgresql://postgres:xybA6dq00mAzJpJ6@db.eggrcgpginpzarkxqehj.supabase.co:5432/postgres';

async function fixData() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    
    // Get the new auth user IDs
    const authQuery = await client.query(`SELECT id, email FROM auth.users WHERE email IN ('admin@eventpulse.com', 'alice@student.com')`);
    
    const adminUser = authQuery.rows.find(u => u.email === 'admin@eventpulse.com');
    const aliceUser = authQuery.rows.find(u => u.email === 'alice@student.com');

    // 1. Rename the old dummy profiles' USNs so they don't conflict
    await client.query(`UPDATE public.profiles SET usn = usn || '_old' WHERE usn IN ('ADMIN01', '1DS20CS001')`);

    // 2. Insert the real profiles
    if (adminUser) {
      await client.query(`
        INSERT INTO public.profiles (id, full_name, usn, email, role, phone, dept) 
        VALUES ($1, 'Admin User', 'ADMIN01', 'admin@eventpulse.com', 'admin', '9999999999', 'CSE')
        ON CONFLICT (id) DO UPDATE SET role = 'admin', email = 'admin@eventpulse.com';
      `, [adminUser.id]);
      
      // Transfer events created by dummy admin to real admin
      await client.query(`UPDATE public.events SET created_by = $1 WHERE created_by = '11111111-1111-1111-1111-111111111111'`, [adminUser.id]);
    }

    if (aliceUser) {
      await client.query(`
        INSERT INTO public.profiles (id, full_name, usn, email, role, phone, dept) 
        VALUES ($1, 'Alice Smith', '1DS20CS001', 'alice@student.com', 'user', '9876543210', 'ISE')
        ON CONFLICT (id) DO UPDATE SET role = 'user', email = 'alice@student.com';
      `, [aliceUser.id]);
      
      // Transfer registrations of dummy alice to real alice
      await client.query(`UPDATE public.registrations SET user_id = $1 WHERE user_id = '22222222-2222-2222-2222-222222222222'`, [aliceUser.id]);
    }
    
    console.log('✅ Real auth profiles linked and ownership transferred!');

  } catch (err) {
    console.error('❌ Error executing SQL:', err.message);
  } finally {
    await client.end();
  }
}

fixData();
