import { getSupabase } from './supabaseClient';
import { capabilities } from '../constants/config';
import { readJson, writeJson, KEYS } from './storage';
import { pinHash } from '../utils/sha256';

// Authentication service. Real mode wraps Supabase Auth (sign-up, sign-in,
// persistent sessions, password reset email, logout). Demo mode keeps a
// clearly-labelled local session so the full journey workflow stays testable
// without credentials.

const DEMO_PROFILE = {
  id: 'demo-passenger',
  full_name: 'Demo Passenger',
  email: 'demo@herizon.app',
  phone: '+919000000001',
  demo: true,
};

export async function currentSession() {
  if (capabilities.supabase) {
    const sb = getSupabase();
    const { data } = await sb.auth.getSession();
    if (!data?.session) return null;
    const { data: user } = await sb.auth.getUser();
    return {
      token: data.session.access_token,
      userId: data.session.user.id,
      email: data.session.user.email,
      demo: false,
    };
  }
  const session = await readJson(KEYS.session, null);
  return session && session.demo ? session : null;
}

export async function signUp({ fullName, email, phone, password }) {
  if (capabilities.supabase) {
    const sb = getSupabase();
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone } },
    });
    if (error) throw new Error(error.message);
    return { needsEmailVerification: !data?.session, userId: data?.user?.id };
  }
  const session = { demo: true, userId: DEMO_PROFILE.id, email };
  await writeJson(KEYS.session, session);
  await writeJson(KEYS.profile, { ...DEMO_PROFILE, email });
  return { needsEmailVerification: false, demo: true };
}

export async function signIn({ email, password }) {
  if (capabilities.supabase) {
    const sb = getSupabase();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return { userId: data.user.id, email: data.user.email, demo: false };
  }
  const session = { demo: true, userId: DEMO_PROFILE.id, email };
  await writeJson(KEYS.session, session);
  await writeJson(KEYS.profile, { ...DEMO_PROFILE, email });
  return { demo: true, userId: DEMO_PROFILE.id };
}

export async function signOut() {
  if (capabilities.supabase) {
    await getSupabase().auth.signOut();
  }
  await writeJson(KEYS.session, null);
}

export async function requestPasswordReset(email) {
  if (capabilities.supabase) {
    const { error } = await getSupabase().auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
    return { sent: true };
  }
  // Demo mode: no email provider is configured; say so plainly.
  return { sent: false, reason: 'Supabase not configured; password reset email cannot be sent in demo mode.' };
}

export async function resendVerification() {
  if (!capabilities.supabase) {
    return { sent: false, reason: 'Supabase not configured.' };
  }
  const sb = getSupabase();
  await sb.auth.resend({ type: 'signup', email: (await currentSession())?.email });
  return { sent: true };
}

// ---------- Safety PINs (normal + emergency fake PIN) ----------
export async function savePins({ normalPin, emergencyPin }) {
  const salt = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const record = {
    salt,
    normalHash: pinHash(normalPin, salt),
    emergencyHash: pinHash(emergencyPin, salt),
  };
  await writeJson(KEYS.pins, record);
  return true;
}

export async function hasPins() {
  const pins = await readJson(KEYS.pins, null);
  return Boolean(pins?.normalHash && pins?.emergencyHash);
}

// Returns 'normal' | 'emergency' | null. Entering the emergency PIN must look
// identical to a normal unlock from the passenger's point of view.
export async function matchPin(pin) {
  const pins = await readJson(KEYS.pins, null);
  if (!pins) return null;
  const hash = pinHash(pin, pins.salt);
  if (hash === pins.emergencyHash) return 'emergency';
  if (hash === pins.normalHash) return 'normal';
  return null;
}
