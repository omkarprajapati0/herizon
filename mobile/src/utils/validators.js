export const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v) => typeof v === 'string' && /^\+?[0-9]{7,15}$/.test(v.trim());
export const isPin = (v) => typeof v === 'string' && /^[0-9]{4,6}$/.test(v.trim());
export const isPassword = (v) => typeof v === 'string' && v.length >= 8;
