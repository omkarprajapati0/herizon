// Minimal input validation helpers (no external schema dependency).

export function bad(res, message) {
  return res.status(400).json({ error: message });
}

export function isString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

export function isPhone(v) {
  return typeof v === 'string' && /^\+?[0-9]{7,15}$/.test(v.trim());
}

export function isCoord(v) {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 180;
}

export function isEmail(v) {
  return typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

export const TRANSPORT_TYPES = ['taxi', 'uber', 'ola', 'auto', 'bus', 'train', 'walk', 'other'];
export const INCIDENT_TYPES = ['silent_sos', 'fake_pin_sos', 'manual_sos', 'escalated_no_response'];
