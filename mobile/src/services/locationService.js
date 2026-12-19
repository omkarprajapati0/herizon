import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

// Location monitoring service.
// - Real mode: Expo Location foreground watch + optional OS background task.
// - Demo mode: labelled simulated GPS playback for judging scenarios.
// All OS-imposed limits (permissions denied, battery optimisation, app
// termination) are surfaced to the caller; nothing is reported as tracked when
// it is not.

export const BACKGROUND_TASK_NAME = 'herizon-background-location';

let backgroundDefined = false;

export function defineBackgroundTask(handler) {
  if (backgroundDefined) return;
  backgroundDefined = true;
  TaskManager.defineTask(BACKGROUND_TASK_NAME, async ({ data, error }) => {
    if (error || !data) return;
    const { locations } = data;
    const fix = locations?.[0];
    if (fix) {
      await handler({
        latitude: fix.coords.latitude,
        longitude: fix.coords.longitude,
        accuracy: fix.coords.accuracy ?? null,
        recordedAt: new Date(fix.timestamp || Date.now()).toISOString(),
        source: 'background-task',
      });
    }
  });
}

export async function requestForegroundPermission() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return { granted: status === 'granted', status };
}

export async function requestBackgroundPermission() {
  if (Platform.OS === 'web') return { granted: false, reason: 'Background location is not supported on web.' };
  try {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        granted: false,
        reason: 'Background location permission was denied. Monitoring continues only while the app is open.',
      };
    }
    return { granted: true };
  } catch {
    return { granted: false, reason: 'This device or build does not expose background location.' };
  }
}

export async function getCurrentFix() {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return null;
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy ?? null,
      recordedAt: new Date(pos.timestamp || Date.now()).toISOString(),
      source: 'device-gps',
    };
  } catch {
    return null;
  }
}

export async function startForegroundWatch(onFix) {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return null;
  try {
    const sub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 15 },
      (pos) => onFix({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy ?? null,
        recordedAt: new Date(pos.timestamp || Date.now()).toISOString(),
        source: 'device-gps',
      }),
    );
    return sub;
  } catch {
    return null;
  }
}

export async function startBackgroundUpdates() {
  if (Platform.OS === 'web') return false;
  try {
    const perm = await Location.getBackgroundPermissionsAsync();
    if (!perm.granted) return false;
    await Location.startLocationUpdatesAsync(BACKGROUND_TASK_NAME, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 15000,
      distanceInterval: 25,
      deferredUpdatesInterval: 60000,
      pausesUpdatesAutomatically: false,
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopBackgroundUpdates() {
  try {
    const has = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_TASK_NAME).catch(() => false);
    if (has) await Location.stopLocationUpdatesAsync(BACKGROUND_TASK_NAME);
  } catch {
    /* not running */
  }
}

// ---------------- DEMO MODE simulated GPS ----------------
// Simulated playback along the labelled demo corridor. Modifiers let the demo
// panel inject a deviation, a prolonged stop, or a connectivity interruption.
// Every simulated fix is tagged { simulated: true } and rendered as SIMULATED
// in the UI so it can never be mistaken for real device GPS.

export class DemoTrackSimulator {
  constructor(routePoints, options = {}) {
    this.route = routePoints;
    this.step = 0;
    this.stationarySteps = 0;
    this.options = options;
    this.simulatedOffline = false;
  }

  setModifiers({ deviate = false, stop = false, offline = false } = {}) {
    this.options = { ...this.options, deviate, stop, offline };
  }

  currentTarget() {
    const i = Math.min(this.route.length - 1, this.step);
    return this.route[i];
  }

  next() {
    const total = this.route.length;
    const midRoute = Math.floor(total / 2);
    const { deviate, stop, offline } = this.options;

    if (offline) {
      this.simulatedOffline = true;
      return null; // caller treats null as "no fresh fix available"
    }
    this.simulatedOffline = false;

    if (stop && this.step >= midRoute) {
      this.stationarySteps += 1;
      const last = this.currentTarget();
      return {
        latitude: last.latitude + (Math.random() - 0.5) * 0.00005,
        longitude: last.longitude + (Math.random() - 0.5) * 0.00005,
        accuracy: 8,
        stationaryMinutes: this.stationarySteps * 1.5,
        simulated: true,
        source: 'demo-simulation',
        recordedAt: new Date().toISOString(),
      };
    }

    if (deviate && this.step >= midRoute) {
      // Walk away perpendicular from the planned corridor.
      this.step = Math.min(total, this.step + 1);
      const base = this.currentTarget();
      return {
        latitude: base.latitude - 0.004,
        longitude: base.longitude + 0.026,
        accuracy: 7,
        stationaryMinutes: 0,
        simulated: true,
        source: 'demo-simulation',
        recordedAt: new Date().toISOString(),
      };
    }

    this.step = Math.min(total, this.step + 1);
    const target = this.currentTarget();
    return {
      latitude: target.latitude,
      longitude: target.longitude,
      accuracy: 6,
      stationaryMinutes: 0,
      simulated: true,
      source: 'demo-simulation',
      recordedAt: new Date().toISOString(),
    };
  }

  get progress() {
    return this.step / Math.max(1, this.route.length - 1);
  }
}
