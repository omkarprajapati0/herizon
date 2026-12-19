import { config, capabilities } from '../config/env.js';
import { assessRisk as localAssess } from './riskEngine.js';

// Uses the Python FastAPI anomaly service when it is running, and falls back
// to the deterministic JS engine otherwise. The response always records which
// engine produced it so nothing is presented as AI output when it is not.

const TIMEOUT_MS = 2500;

export async function assess(inputs) {
  if (!capabilities.aiEngine) {
    return { ...localAssess(inputs), engine: 'deterministic-js' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(`${config.aiEngineUrl.replace(/\/$/, '')}/risk/assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inputs),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`ai-engine status ${res.status}`);
    const body = await res.json();
    return { ...body, engine: 'fastapi-anomaly' };
  } catch {
    return { ...localAssess(inputs), engine: 'deterministic-js' };
  }
}
