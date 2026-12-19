import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appConfig, capabilities } from '../constants/config';

// Supabase Authentication + owner-scoped database access. Only the anon key is
// used on-device; Row Level Security enforces that a session can only ever
// read its own rows. Returns null when credentials are not configured.

let client = null;

export function getSupabase() {
  if (!capabilities.supabase) return null;
  if (client) return client;
  client = createClient(appConfig.supabaseUrl, appConfig.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
