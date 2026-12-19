import { createClient } from '@supabase/supabase-js';
import { config, capabilities } from '../config/env.js';

// Server-side Supabase client using the service role key. This key must only
// ever exist in backend environment variables, never in the mobile app.

let client = null;

export function getSupabase() {
  if (client) return client;
  if (!capabilities.supabase) return null;
  client = createClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: { persistSession: false },
  });
  return client;
}
