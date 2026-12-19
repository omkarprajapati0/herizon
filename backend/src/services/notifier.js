import { config, capabilities } from '../config/env.js';
import { repo } from './repository.js';

// Notification dispatcher. Channels:
//   push -> Firebase Cloud Messaging (legacy server key) when configured
//   sms  -> configured SMS gateway when configured
// Every attempt is recorded with its true delivery status. If a channel is
// not configured, the recorded status is 'failed' with the reason, unless the
// backend runs in DEMO_MODE where the status is 'simulated' and explicitly
// labelled as a simulated demo event.

function guardianJourneyLink(token) {
  return `${config.publicBaseUri || 'http://localhost:8080'}/api/guardian/journey/${token}`;
}

function guardianIncidentLink(token) {
  return `${config.publicBaseUri || 'http://localhost:8080'}/api/guardian/incident/${token}`;
}

function mapsLink(lat, lng) {
  return lat != null && lng != null
    ? `https://www.google.com/maps?q=${lat},${lng}`
    : null;
}

export function buildEmergencyMessage({ passengerName, incidentType, location, journey, createdAt, incidentToken }) {
  const lines = [
    `HERIZON EMERGENCY ALERT`,
    `${passengerName} activated ${incidentType.replace(/_/g, ' ')} at ${createdAt}.`,
  ];
  if (location) {
    lines.push(`Last known location: ${location.latitude}, ${location.longitude}`);
    lines.push(mapsLink(location.latitude, location.longitude));
  }
  if (journey) {
    lines.push(`Destination: ${journey.destination} (${journey.transport_type}).`);
    if (journey.driver_name) lines.push(`Driver: ${journey.driver_name}.`);
    if (journey.vehicle_number) lines.push(`Vehicle: ${journey.vehicle_number}.`);
  }
  if (incidentToken) lines.push(`Guardian link: ${guardianIncidentLink(incidentToken)}`);
  return lines.join('\n');
}

export function buildJourneyStartedMessage({ passengerName, journey, journeyToken }) {
  const lines = [
    `HERIZON journey started`,
    `${passengerName} started a ${journey.transport_type} trip to ${journey.destination}.`,
    journey.started_at ? `Started at ${journey.started_at}.` : null,
    guardianJourneyLink(journeyToken || journey.share_token),
  ].filter(Boolean);
  return lines.join('\n');
}

async function sendPush(deviceToken, message) {
  if (!capabilities.fcm) {
    return { sent: false, status: 'failed', reason: 'FCM not configured' };
  }
  const res = await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      Authorization: `key=${config.fcmServerKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ to: deviceToken, priority: 'high', data: { message } }),
  });
  const bodyText = await res.text();
  return {
    sent: res.ok,
    status: res.ok ? 'sent' : 'failed',
    reason: res.ok ? bodyText.slice(0, 200) : `HTTP ${res.status}: ${bodyText.slice(0, 200)}`,
  };
}

async function sendSms(phone, message) {
  if (!capabilities.sms) {
    return { sent: false, status: 'failed', reason: 'SMS gateway not configured' };
  }
  const res = await fetch(config.sms.providerUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.sms.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: phone,
      from: config.sms.senderId,
      text: message,
    }),
  });
  const bodyText = await res.text();
  return {
    sent: res.ok,
    status: res.ok ? 'sent' : 'failed',
    reason: res.ok ? bodyText.slice(0, 200) : `HTTP ${res.status}: ${bodyText.slice(0, 200)}`,
  };
}

// contacts: [{ id, phone, contact_name }]
export async function dispatch(userId, contacts, { type, message, journeyId, incidentId, channel }) {
  const results = [];
  for (const contact of contacts) {
    let outcome;
    if (channel === 'push' && contact.device_token) {
      outcome = await sendPush(contact.device_token, message);
    } else {
      outcome = await sendSms(contact.phone, message);
    }
    const deliveryStatus = config.demoMode && !outcome.sent && outcome.reason?.includes('not configured')
      ? 'simulated'
      : outcome.status;
    await repo.addNotification(userId, {
      incident_id: incidentId ?? null,
      journey_id: journeyId ?? null,
      recipient: contact.phone,
      recipient_contact_id: contact.id ?? null,
      notification_type: type,
      channel: channel === 'push' && contact.device_token ? 'push' : 'sms',
      delivery_status: deliveryStatus,
      provider_response: config.demoMode && deliveryStatus === 'simulated'
        ? 'DEMO MODE: simulated delivery, no provider contacted'
        : `${outcome.sent ? 'ok' : 'error'} ${outcome.reason || ''}`.slice(0, 300),
    });
    results.push({ contact: contact.contact_name, status: deliveryStatus });
  }
  return results;
}
