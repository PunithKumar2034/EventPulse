const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://pmgszabvajrqnbleveal.supabase.co';
const supabaseAnonKey = 'sb_publishable_NJmhO8wGTDEzosHdxZgEvQ_pgEa86ip';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testAdminLogin() {
  console.log('Testing sign in with admin@gmail.com...');

  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'admin@gmail.com',
    password: 'Admin@0987'
  });

  if (error) {
    console.error('❌ Login failed:', error.message);
    process.exit(1);
  }

  console.log('✅ Sign in successful for User ID:', data.user.id);

  // Fetch user profile
  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (profErr) {
    console.error('❌ Profile fetch failed:', profErr.message);
    process.exit(1);
  }

  console.log('✅ Profile fetched:', profile);
  if (profile.role === 'admin') {
    console.log('🎉 Role is "admin". Redirection target: /admin');
  } else {
    console.error('❌ Role is not admin:', profile.role);
    process.exit(1);
  }
}

testAdminLogin();
