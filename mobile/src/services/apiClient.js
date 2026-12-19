import { appConfig, capabilities } from '../constants/config';

// REST client for the HERIZON backend. When the backend is configured we send
// the Supabase access token (real mode) or the labelled demo token (demo
// backend). Network failures are surfaced as { offline: true } so the caller
// can queue the operation instead of pretending it succeeded.

const TIMEOUT_MS = 6000;

async function request(path, { method = 'GET', body, token } = {}) {
  if (!capabilities.backend) return { ok: false, offline: true, unconfigured: true };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${appConfig.apiBaseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data: json };
  } catch {
    return { ok: false, offline: true };
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: (path, token) => request(path, { method: 'GET', token }),
  post: (path, body, token) => request(path, { method: 'POST', body, token }),
  patch: (path, body, token) => request(path, { method: 'PATCH', body, token }),
  del: (path, token) => request(path, { method: 'DELETE', token }),
};

export async function backendHealth() {
  const res = await request('/health');
  if (!res.ok) return { reachable: false };
  return { reachable: true, capabilities: res.data.capabilities, demoMode: res.data.demoMode };
}
