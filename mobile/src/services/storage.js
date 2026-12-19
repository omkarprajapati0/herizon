import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  session: 'herizon.session',
  profile: 'herizon.profile',
  contacts: 'herizon.contacts',
  journeys: 'herizon.journeys',
  incidents: 'herizon.incidents',
  notifications: 'herizon.notifications',
  offlineQueue: 'herizon.offlineQueue',
  pins: 'herizon.pins',
  demoState: 'herizon.demoState',
  onboardingSeen: 'herizon.onboardingSeen',
};

export async function readJson(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function writeJson(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
