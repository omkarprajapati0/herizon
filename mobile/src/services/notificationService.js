import { Platform } from 'react-native';
import { recordNotification } from './dataService';
import { capabilities } from '../constants/config';

// Notification service.
// - In-app safety prompts always use local notifications when permission is
//   granted; those prompts are HERIZON's own UI surface.
// - Guardian dispatch happens on the backend (FCM/SMS). The mobile client
//   never claims delivery; it records the backend response or an explicit
//   'not configured' failure. In demo mode records are labelled simulated.

const Notifications = Platform.OS === 'web' ? null : require('expo-notifications');
Notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission() {
  if (!Notifications) return false;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function presentLocalPrompt({ title, body }) {
  if (!Notifications) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function notifyGuardians(session, { incident, contacts, journey, profile }) {
  // Real guardian notification is a backend concern. When a backend is
  // configured the incident endpoint already dispatched to FCM/SMS; here we
  // record the in-app audit entry with honest status.
  const status = capabilities.demo ? 'simulated' : 'failed';
  const reason = capabilities.demo
    ? 'DEMO MODE: guardian notification simulated; no SMS/push provider contacted'
    : 'Guardian dispatch requires the backend with FCM/SMS configured';
  for (const contact of contacts) {
    await recordNotification(session, {
      incident_id: incident.id,
      recipient: contact.phone || contact.contact_name,
      recipient_contact_id: contact.id,
      notification_type: 'emergency',
      channel: 'inapp',
      delivery_status: status,
      provider_response: reason,
    });
  }
  return { status, reason };
}
