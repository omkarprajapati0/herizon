import 'dotenv/config';

const bool = (v) => String(v).toLowerCase() === 'true';

export const config = {
  port: Number(process.env.PORT || 8080),
  nodeEnv: process.env.NODE_ENV || 'development',
  demoMode: bool(process.env.DEMO_MODE),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  aiEngineUrl: process.env.AI_ENGINE_URL || '',
  fcmServerKey: process.env.FCM_SERVER_KEY || '',
  sms: {
    providerUrl: process.env.SMS_PROVIDER_URL || '',
    apiKey: process.env.SMS_PROVIDER_API_KEY || '',
    senderId: process.env.SMS_SENDER_ID || 'HERIZON',
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
    maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 240),
  },
};

export const capabilities = {
  supabase: Boolean(config.supabaseUrl && config.supabaseServiceKey),
  directions: Boolean(config.googleMapsApiKey),
  aiEngine: Boolean(config.aiEngineUrl),
  fcm: Boolean(config.fcmServerKey),
  sms: Boolean(config.sms.providerUrl && config.sms.apiKey),
};
