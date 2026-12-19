import { config } from '../config/env.js';

// Simple fixed-window in-memory rate limiter, adequate for a single node.

const buckets = new Map();

export function rateLimit(req, res, next) {
  const key = req.userId || req.ip || 'anon';
  const nowTs = Date.now();
  const bucket = buckets.get(key) || { count: 0, resetAt: nowTs + config.rateLimit.windowMs };
  if (nowTs > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = nowTs + config.rateLimit.windowMs;
  }
  bucket.count += 1;
  buckets.set(key, bucket);
  if (bucket.count > config.rateLimit.maxRequests) {
    return res.status(429).json({ error: 'rate limit exceeded' });
  }
  return next();
}
