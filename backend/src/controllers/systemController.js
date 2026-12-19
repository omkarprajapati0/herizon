import { capabilities, config } from '../config/env.js';
import { repo } from '../services/repository.js';
import { assess } from '../services/aiEngine.js';

export async function health(req, res) {
  return res.json({
    status: 'ok',
    dataBackend: repo.backend(),
    demoMode: config.demoMode,
    capabilities: {
      supabase: capabilities.supabase,
      directions: capabilities.directions,
      aiEngine: capabilities.aiEngine,
      fcmPush: capabilities.fcm,
      sms: capabilities.sms,
    },
  });
}

export async function assessRaw(req, res) {
  const result = await assess(req.body || {});
  return res.json(result);
}

export async function listNotifications(req, res) {
  return res.json({ notifications: await repo.listNotifications(req.userId) });
}
