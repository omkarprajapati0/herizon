import NetInfo from '@react-native-community/netinfo';
import { readJson, writeJson, KEYS } from './storage';

// Offline support: pending monitoring operations are queued locally when
// connectivity drops and flushed in order when it returns. The queue never
// fabricates success; entries keep their queued/synced state.

export async function enqueueOp(op) {
  const q = await readJson(KEYS.offlineQueue, []);
  q.push({ id: `${Date.now()}-${Math.floor(Math.random() * 1e5)}`, queuedAt: new Date().toISOString(), state: 'queued', ...op });
  await writeJson(KEYS.offlineQueue, q);
  return q.length;
}

export async function pendingOps() {
  const q = await readJson(KEYS.offlineQueue, []);
  return q.filter((o) => o.state === 'queued');
}

export async function flushQueue(runner) {
  const q = await readJson(KEYS.offlineQueue, []);
  const remaining = [];
  for (const op of q) {
    if (op.state !== 'queued') continue;
    try {
      const ok = await runner(op);
      if (ok) continue; // dropped once synced
    } catch {
      /* keep queued */
    }
    remaining.push(op);
  }
  await writeJson(KEYS.offlineQueue, remaining);
  return q.length - remaining.length;
}

export function watchConnectivity(onChange) {
  return NetInfo.addEventListener((state) => onChange(Boolean(state.isConnected)));
}
