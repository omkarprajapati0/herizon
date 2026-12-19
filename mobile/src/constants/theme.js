// HERIZON design tokens. Single source of truth for the premium dark theme.

export const colors = {
  bg: '#080B0A',
  bgSecondary: '#111714',
  card: '#151C18',
  border: '#232B26',
  accent: '#39F27A',
  accentSoft: '#B5F7C9',
  text: '#FFFFFF',
  textSecondary: '#A3ADA7',
  danger: '#FF4545',
  warn: '#FFB547',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radii = { sm: 10, md: 14, lg: 20, pill: 999 };

export const typography = {
  title: { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: 0.2 },
  h2: { fontSize: 20, fontWeight: '700', color: colors.text },
  h3: { fontSize: 16, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, fontWeight: '400', color: colors.textSecondary, lineHeight: 21 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.6, textTransform: 'uppercase' },
  mono: { fontSize: 13, fontWeight: '600', color: colors.accent, letterSpacing: 0.4 },
};

// Safety status model used across the dashboard, journey and emergency flows.
export const SAFETY_STATUS = {
  IDLE: { key: 'idle', label: 'NOT TRAVELLING', tone: 'neutral' },
  ACTIVE: { key: 'active', label: 'JOURNEY ACTIVE', tone: 'accent' },
  MONITORING: { key: 'monitoring', label: 'MONITORING', tone: 'accent' },
  VERIFY: { key: 'verify', label: 'SAFETY VERIFICATION REQUIRED', tone: 'warn' },
  EMERGENCY: { key: 'emergency', label: 'EMERGENCY ACTIVATED', tone: 'danger' },
};

export const RISK_LEVELS = {
  low: { label: 'LOW RISK', color: colors.accent, range: '0–29', action: 'Continue monitoring' },
  medium: { label: 'MEDIUM RISK', color: colors.warn, range: '30–59', action: 'Safety verification prompt' },
  high: { label: 'HIGH RISK', color: '#FF8A3D', range: '60–79', action: 'Escalated verification' },
  critical: { label: 'CRITICAL RISK', color: colors.danger, range: '80–100', action: 'Emergency escalation' },
};
