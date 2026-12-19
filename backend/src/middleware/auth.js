import { getSupabase } from '../services/supabase.js';
import { capabilities, config } from '../config/env.js';
import { DEMO_USER_ID } from '../config/constants.js';

// Bearer-token authorization. Real mode: the token is a Supabase access token
// verified server-side with auth.getUser. Demo mode: only when DEMO_MODE=true,
// a literal 'demo' token maps to the labelled demo passenger.

export { DEMO_USER_ID };

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (capabilities.supabase) {
    if (!token) return res.status(401).json({ error: 'missing bearer token' });
    try {
      const { data, error } = await getSupabase().auth.getUser(token);
      if (error || !data?.user) return res.status(401).json({ error: 'invalid token' });
      req.userId = data.user.id;
      req.demo = false;
      return next();
    } catch (err) {
      return res.status(503).json({ error: 'auth service unavailable' });
    }
  }

  if (config.demoMode && token === 'demo') {
    req.userId = DEMO_USER_ID;
    req.demo = true;
    return next();
  }
  return res.status(401).json({
    error: 'Supabase credentials not configured and demo mode is off',
  });
}
