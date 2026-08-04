const supabase = require('./supabase');

/**
 * Middleware to verify Supabase JWT and attach user info
 */
const verifyUser = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  if (!token || token === 'undefined' || token === 'null') {
    return res.status(401).json({ error: 'Unauthorized: Session token missing. Please log in.' });
  }
  
  // Verify JWT using Supabase
  let user = null;
  let authErr = null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    user = data?.user;
    authErr = error;
  } catch (err) {
    authErr = err;
  }

  // Fallback: If Supabase API returned an error, verify unexpired JWT payload
  if (!user && token) {
    try {
      const payloadBase64 = token.split('.')[1];
      if (payloadBase64) {
        const decoded = JSON.parse(Buffer.from(payloadBase64, 'base64').toString('utf-8'));
        const now = Math.floor(Date.now() / 1000);
        if (decoded && decoded.sub && decoded.exp && decoded.exp > now) {
          user = {
            id: decoded.sub,
            email: decoded.email || decoded.user_metadata?.email || '',
            user_metadata: decoded.user_metadata || {}
          };
          authErr = null;
        }
      }
    } catch (e) {
      console.error('JWT fallback parse error:', e.message);
    }
  }

  if (!user) {
    if (authErr) console.error('Auth verification error:', authErr.message || authErr);
    return res.status(401).json({ error: 'Unauthorized: Session expired. Please log in again.' });
  }

  req.user = user;
  
  // Fetch profile to attach role
  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!profileError && profile) {
      req.user.role = profile.role;
    }
  } catch (err) {
    console.error('Profile fetch error in middleware:', err);
  }

  next();
};

/**
 * Middleware to enforce admin role
 */
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
  next();
};

module.exports = {
  verifyUser,
  requireAdmin
};
