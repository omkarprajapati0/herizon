import { api } from './apiClient';
import { getSupabase } from './supabaseClient';
import { capabilities } from '../constants/config';
import { readJson, writeJson, KEYS } from './storage';
import { assessRiskLocal } from '../utils/localRisk';

// Unified data layer. Backend mode -> authenticated REST. Supabase-only mode
// -> direct owner-scoped table access under RLS. Offline/unconfigured ->
// clearly-labelled local store so workflows remain demonstrable without ever
// presenting demo rows as production data.

const uid = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const nowIso = () => new Date().toISOString();

function authHeader(session) {
  if (!session) return null;
  return session.demo ? 'demo' : session.token;
}

// ---------------- contacts ----------------
export async function listContacts(session) {
  if (capabilities.backend) {
    const res = await api.get('/api/contacts', authHeader(session));
    if (res.ok) return res.data.contacts;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const sb = getSupabase();
    const { data } = await sb.from('trusted_contacts').select('*').order('created_at');
    if (data) return data;
  }
  return readJson(KEYS.contacts, []);
}

export async function createContact(session, { contactName, phone, relationship, isPrimary }) {
  if (capabilities.backend) {
    const res = await api.post('/api/contacts', {
      contactName, phone, relationship, isPrimary,
    }, authHeader(session));
    if (res.ok) return res.data.contact;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const sb = getSupabase();
    const { data, error } = await sb.from('trusted_contacts').insert({
      contact_name: contactName, phone, relationship: relationship || 'Friend', is_primary: !!isPrimary,
    }).select().single();
    if (!error) return data;
  }
  const contacts = await readJson(KEYS.contacts, []);
  const row = {
    id: uid(),
    contact_name: contactName,
    phone,
    relationship: relationship || 'Friend',
    is_primary: !!isPrimary,
    created_at: nowIso(),
    demo: capabilities.demo,
  };
  contacts.push(row);
  await writeJson(KEYS.contacts, contacts);
  return row;
}

export async function updateContact(session, id, patch) {
  const body = {
    contactName: patch.contact_name,
    phone: patch.phone,
    relationship: patch.relationship,
    isPrimary: patch.is_primary,
  };
  if (capabilities.backend) {
    const res = await api.patch(`/api/contacts/${id}`, body, authHeader(session));
    if (res.ok) return res.data.contact;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const sb = getSupabase();
    const sbPatch = {};
    if (patch.contact_name !== undefined) sbPatch.contact_name = patch.contact_name;
    if (patch.phone !== undefined) sbPatch.phone = patch.phone;
    if (patch.relationship !== undefined) sbPatch.relationship = patch.relationship;
    if (patch.is_primary !== undefined) sbPatch.is_primary = patch.is_primary;
    await sb.from('trusted_contacts').update(sbPatch).eq('id', id);
  }
  const contacts = await readJson(KEYS.contacts, []);
  const row = contacts.find((c) => c.id === id);
  if (row) Object.assign(row, patch);
  await writeJson(KEYS.contacts, contacts);
  return row;
}

export async function deleteContact(session, id) {
  if (capabilities.backend) {
    const res = await api.del(`/api/contacts/${id}`, authHeader(session));
    if (res.ok) return true;
  }
  if (capabilities.supabase && !capabilities.backend) {
    await getSupabase().from('trusted_contacts').delete().eq('id', id);
  }
  const contacts = await readJson(KEYS.contacts, []);
  await writeJson(KEYS.contacts, contacts.filter((c) => c.id !== id));
  return true;
}

export async function sendTestNotification(session, contact) {
  if (capabilities.backend) {
    const res = await api.post(`/api/contacts/${contact.id}/test-notification`, {}, authHeader(session));
    if (res.ok) return res.data.results;
  }
  await recordNotification(session, {
    recipient: contact.phone || contact.contact_name,
    notification_type: 'test',
    channel: 'inapp',
    delivery_status: capabilities.demo ? 'simulated' : 'failed',
    provider_response: capabilities.demo
      ? 'DEMO MODE: simulated guardian notification'
      : 'No push/SMS provider configured',
  });
  return [{ contact: contact.contact_name, status: capabilities.demo ? 'simulated' : 'failed' }];
}

// ---------------- journeys ----------------
export async function listJourneys(session) {
  if (capabilities.backend) {
    const res = await api.get('/api/journeys', authHeader(session));
    if (res.ok) return res.data.journeys;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const { data } = await getSupabase().from('journeys').select('*').order('started_at', { ascending: false });
    if (data) return data;
  }
  return readJson(KEYS.journeys, []);
}

export async function startJourney(session, payload) {
  if (capabilities.backend) {
    const res = await api.post('/api/journeys', payload, authHeader(session));
    if (res.ok) return res.data;
  }
  // Local/supabase-direct fallback start.
  const journeys = await readJson(KEYS.journeys, []);
  const row = {
    id: uid(),
    start_location: payload.startLocation,
    start_latitude: payload.startLatitude,
    start_longitude: payload.startLongitude,
    destination: payload.destination,
    dest_latitude: payload.destLatitude,
    dest_longitude: payload.destLongitude,
    transport_type: payload.transportType,
    driver_name: payload.driverName || null,
    vehicle_number: payload.vehicleNumber || null,
    contacts_to_notify: payload.contactIds || [],
    route_polyline: payload.routePoints || null,
    expected_duration_seconds: payload.expectedDurationSec || null,
    status: 'active',
    started_at: nowIso(),
    ended_at: null,
    share_token: uid(),
    local_events: [{
      id: uid(), event_type: 'journey_started', risk_level: 'low', risk_score: 0,
      description: `Journey started towards ${payload.destination}`, created_at: nowIso(),
    }],
    local_locations: [],
    demo: capabilities.demo,
  };
  journeys.unshift(row);
  await writeJson(KEYS.journeys, journeys);
  return { journey: row, routeSource: payload.routePoints ? 'local-demo-corridor' : 'none', notified: [] };
}

export async function completeJourney(session, journeyId) {
  if (capabilities.backend) {
    const res = await api.post(`/api/journeys/${journeyId}/complete`, {}, authHeader(session));
    if (res.ok) return res.data.journey;
  }
  if (capabilities.supabase && !capabilities.backend) {
    await getSupabase().from('journeys').update({ status: 'completed', ended_at: nowIso() }).eq('id', journeyId);
  }
  const journeys = await readJson(KEYS.journeys, []);
  const row = journeys.find((j) => j.id === journeyId);
  if (row) {
    row.status = 'completed';
    row.ended_at = nowIso();
    row.local_events?.push({
      id: uid(), event_type: 'journey_completed', risk_level: 'low', risk_score: 0,
      description: 'Passenger confirmed safe arrival', created_at: nowIso(),
    });
  }
  await writeJson(KEYS.journeys, journeys);
  return row;
}

export async function journeyDetail(session, journeyId) {
  if (capabilities.backend) {
    const res = await api.get(`/api/journeys/${journeyId}`, authHeader(session));
    if (res.ok) return res.data;
  }
  const journeys = await readJson(KEYS.journeys, []);
  const journey = journeys.find((j) => j.id === journeyId);
  return {
    journey,
    events: journey?.local_events || [],
    locations: journey?.local_locations || [],
  };
}

export async function recordLocationUpdate(session, journeyId, loc) {
  if (capabilities.backend) {
    const res = await api.post(`/api/journeys/${journeyId}/location`, loc, authHeader(session));
    if (res.ok) return res.data;
  }
  if (capabilities.supabase && !capabilities.backend) {
    await getSupabase().from('location_updates').insert({
      journey_id: journeyId, latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.accuracy ?? null,
    });
  }
  const journeys = await readJson(KEYS.journeys, []);
  const row = journeys.find((j) => j.id === journeyId);
  if (row) {
    row.local_locations?.push({ ...loc, recorded_at: loc.recordedAt || nowIso() });
    await writeJson(KEYS.journeys, journeys);
  }
  return null;
}

export async function recordRiskEvent(session, journeyId, evt) {
  if (capabilities.backend) {
    const pathMap = {
      safety_verification_prompted: 'verification/prompt',
      safety_verification_confirmed: 'verification/confirm',
      safety_verification_missed: 'verification/missed',
    };
    const suffix = pathMap[evt.event_type];
    if (suffix) {
      const res = await api.post(`/api/journeys/${journeyId}/${suffix}`, { signals: evt.signals }, authHeader(session));
      if (res.ok) return true;
    }
  }
  const journeys = await readJson(KEYS.journeys, []);
  const row = journeys.find((j) => j.id === journeyId);
  if (row) {
    row.local_events?.push({ id: uid(), created_at: nowIso(), ...evt });
    await writeJson(KEYS.journeys, journeys);
  }
  return true;
}

export async function listRiskEvents(session, journeyId) {
  if (capabilities.backend) {
    const res = await api.get(`/api/journeys/${journeyId}`, authHeader(session));
    if (res.ok) return res.data.events;
  }
  const detail = await journeyDetail(session, journeyId);
  return detail.events;
}

// ---------------- incidents ----------------
export async function listIncidents(session) {
  if (capabilities.backend) {
    const res = await api.get('/api/incidents', authHeader(session));
    if (res.ok) return res.data.incidents;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const { data } = await getSupabase().from('emergency_incidents').select('*').order('created_at', { ascending: false });
    if (data) return data;
  }
  return readJson(KEYS.incidents, []);
}

export async function createIncident(session, { incidentType, journeyId, latitude, longitude }) {
  if (capabilities.backend) {
    const res = await api.post('/api/incidents', {
      incidentType, journeyId, latitude, longitude,
    }, authHeader(session));
    if (res.ok) {
      return {
        incident: res.data.incident,
        notified: res.data.notified,
        guardianLink: res.data.guardianLink,
        backend: true,
      };
    }
  }
  if (capabilities.supabase && !capabilities.backend) {
    const sb = getSupabase();
    const { data, error } = await sb.from('emergency_incidents').insert({
      incident_type: incidentType,
      journey_id: journeyId || null,
      last_known_latitude: latitude ?? null,
      last_known_longitude: longitude ?? null,
      last_location_at: nowIso(),
    }).select().single();
    if (!error) return { incident: data, notified: [], backend: true };
  }
  const incidents = await readJson(KEYS.incidents, []);
  const row = {
    id: uid(),
    journey_id: journeyId || null,
    incident_type: incidentType,
    status: 'active',
    last_known_latitude: latitude ?? null,
    last_known_longitude: longitude ?? null,
    last_location_at: nowIso(),
    created_at: nowIso(),
    resolved_at: null,
    share_token: uid(),
    demo: capabilities.demo,
  };
  incidents.unshift(row);
  await writeJson(KEYS.incidents, incidents);
  return { incident: row, notified: [], backend: false };
}

export async function resolveIncident(session, incidentId) {
  if (capabilities.backend) {
    const res = await api.post(`/api/incidents/${incidentId}/resolve`, {}, authHeader(session));
    if (res.ok) return res.data.incident;
  }
  if (capabilities.supabase && !capabilities.backend) {
    await getSupabase().from('emergency_incidents').update({ status: 'resolved', resolved_at: nowIso() }).eq('id', incidentId);
  }
  const incidents = await readJson(KEYS.incidents, []);
  const row = incidents.find((i) => i.id === incidentId);
  if (row) {
    row.status = 'resolved';
    row.resolved_at = nowIso();
  }
  await writeJson(KEYS.incidents, incidents);
  return row;
}

export async function incidentDetail(session, incidentId) {
  if (capabilities.backend) {
    const res = await api.get(`/api/incidents/${incidentId}`, authHeader(session));
    if (res.ok) return res.data;
  }
  const incidents = await readJson(KEYS.incidents, []);
  const incident = incidents.find((i) => i.id === incidentId);
  const journeys = await readJson(KEYS.journeys, []);
  const journey = journeys.find((j) => j.id === incident?.journey_id);
  return { incident, journey, events: journey?.local_events || [] };
}

// ---------------- notifications ----------------
export async function recordNotification(session, payload) {
  if (capabilities.backend && payload.incident_id) {
    // Backend records notifications itself during incident creation.
    return true;
  }
  const list = await readJson(KEYS.notifications, []);
  list.unshift({ id: uid(), created_at: nowIso(), ...payload });
  await writeJson(KEYS.notifications, list.slice(0, 200));
  return true;
}

export async function listNotifications(session) {
  if (capabilities.backend) {
    const res = await api.get('/api/notifications', authHeader(session));
    if (res.ok) return res.data.notifications;
  }
  if (capabilities.supabase && !capabilities.backend) {
    const { data } = await getSupabase().from('notifications').select('*').order('created_at', { ascending: false });
    if (data) return data;
  }
  return readJson(KEYS.notifications, []);
}

// ---------------- risk ----------------
export async function assessRisk(session, inputs) {
  if (capabilities.backend) {
    const res = await api.post('/api/risk/assess', inputs, authHeader(session));
    if (res.ok) return { ...res.data, engine: res.data.engine || 'backend' };
  }
  return assessRiskLocal(inputs);
}
