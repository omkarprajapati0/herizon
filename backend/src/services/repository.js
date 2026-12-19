import { randomUUID } from 'node:crypto';
import { getSupabase } from './supabase.js';
import { capabilities, config } from '../config/env.js';
import { DEMO_USER_ID, DEMO_PROFILE } from '../config/constants.js';

// Repository layer: Supabase when configured, in-memory store when
// DEMO_MODE=true. Real deployments must keep DEMO_MODE=false so that no
// workflow silently runs on the labelled demo store.

const memory = () => ({
  profiles: new Map(),
  contacts: new Map(),
  journeys: new Map(),
  locations: new Map(), // journeyId -> []
  riskEvents: new Map(), // journeyId -> []
  incidents: new Map(),
  notifications: new Map(), // userId -> []
});

let store = null;

function ensureStore() {
  if (!store) {
    store = memory();
    if (config.demoMode) {
      // Labelled demo-mode dataset: one demo passenger plus guardian contacts.
      store.profiles.set(DEMO_USER_ID, { ...DEMO_PROFILE, created_at: now() });
      [
        { contact_name: 'Demo Guardian One', phone: '+919000000002', relationship: 'Sister', is_primary: true },
        { contact_name: 'Demo Guardian Two', phone: '+919000000003', relationship: 'Friend', is_primary: false },
      ].forEach((c) => {
        const id = uuid();
        store.contacts.set(id, { id, user_id: DEMO_USER_ID, created_at: now(), ...c });
      });
    }
  }
  return store;
}

function rows(map) {
  return [...map.values()];
}

const uuid = () => randomUUID();
const now = () => new Date().toISOString();

export const repo = {
  backend: () => (capabilities.supabase ? 'supabase' : 'demo-memory'),

  // ---------- journeys ----------
  async createJourney(userId, data) {
    if (capabilities.supabase) {
      const sb = getSupabase();
      const { data: row, error } = await sb.from('journeys').insert({
        user_id: userId,
        start_location: data.startLocation,
        start_latitude: data.startLatitude ?? null,
        start_longitude: data.startLongitude ?? null,
        destination: data.destination,
        dest_latitude: data.destLatitude ?? null,
        dest_longitude: data.destLongitude ?? null,
        transport_type: data.transportType,
        driver_name: data.driverName ?? null,
        vehicle_number: data.vehicleNumber ?? null,
        contacts_to_notify: data.contactIds ?? [],
        route_polyline: data.routePolyline ?? null,
        expected_duration_seconds: data.expectedDurationSec ?? null,
      }).select().single();
      if (error) throw error;
      return row;
    }
    const s = ensureStore();
    // Demo rows intentionally mirror the Supabase column names so controllers
    // treat both backends identically.
    const row = {
      id: uuid(),
      user_id: userId,
      start_location: data.startLocation,
      start_latitude: data.startLatitude ?? null,
      start_longitude: data.startLongitude ?? null,
      destination: data.destination,
      dest_latitude: data.destLatitude ?? null,
      dest_longitude: data.destLongitude ?? null,
      transport_type: data.transportType,
      driver_name: data.driverName ?? null,
      vehicle_number: data.vehicleNumber ?? null,
      contacts_to_notify: data.contactIds ?? [],
      route_polyline: data.routePolyline ?? null,
      route_source: data.routeSource ?? null,
      expected_duration_seconds: data.expectedDurationSec ?? null,
      status: 'active',
      started_at: now(),
      ended_at: null,
      share_token: uuid(),
    };
    s.journeys.set(row.id, row);
    s.locations.set(row.id, []);
    s.riskEvents.set(row.id, []);
    return row;
  },

  async listJourneys(userId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('journeys').select('*')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    }
    return rows(ensureStore().journeys)
      .filter((j) => j.user_id === userId)
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
  },

  async getJourney(journeyId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('journeys').select('*').eq('id', journeyId).single();
      if (error) throw error;
      return data;
    }
    return ensureStore().journeys.get(journeyId) || null;
  },

  async getJourneyByToken(token) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('journeys').select('*').eq('share_token', token).maybeSingle();
      if (error) throw error;
      return data;
    }
    return rows(ensureStore().journeys).find((j) => j.share_token === token) || null;
  },

  async updateJourney(journeyId, patch) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('journeys').update(patch).eq('id', journeyId).select().single();
      if (error) throw error;
      return data;
    }
    const j = ensureStore().journeys.get(journeyId);
    if (!j) return null;
    Object.assign(j, patch);
    return j;
  },

  // ---------- location updates ----------
  async addLocation(journeyId, loc) {
    if (capabilities.supabase) {
      const { error } = await getSupabase().from('location_updates').insert({
        journey_id: journeyId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy ?? null,
      });
      if (error) throw error;
      return true;
    }
    ensureStore().locations.get(journeyId)?.push({ ...loc, recorded_at: now() });
    return true;
  },

  async listLocations(journeyId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('location_updates').select('latitude,longitude,recorded_at')
        .eq('journey_id', journeyId)
        .order('recorded_at', { ascending: true })
        .limit(2000);
      if (error) throw error;
      return data;
    }
    return ensureStore().locations.get(journeyId) || [];
  },

  // ---------- risk events ----------
  async addRiskEvent(journeyId, evt) {
    const payload = {
      journey_id: journeyId,
      event_type: evt.event_type,
      risk_score: evt.risk_score ?? null,
      risk_level: evt.risk_level ?? null,
      description: evt.description,
      signals: evt.signals ?? null,
    };
    if (capabilities.supabase) {
      const { error } = await getSupabase().from('risk_events').insert(payload);
      if (error) throw error;
      return true;
    }
    ensureStore().riskEvents.get(journeyId)?.push({ id: uuid(), ...payload, created_at: now(), acknowledged: false });
    return true;
  },

  async listRiskEvents(journeyId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('risk_events').select('*')
        .eq('journey_id', journeyId)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    }
    return (ensureStore().riskEvents.get(journeyId) || []).slice().reverse();
  },

  // ---------- trusted contacts ----------
  async listContacts(userId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('trusted_contacts').select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    }
    return rows(ensureStore().contacts).filter((c) => c.user_id === userId);
  },

  async addContact(userId, data) {
    if (capabilities.supabase) {
      const { data: row, error } = await getSupabase()
        .from('trusted_contacts').insert({
          user_id: userId,
          contact_name: data.contact_name,
          phone: data.phone,
          relationship: data.relationship,
          is_primary: Boolean(data.is_primary),
        }).select().single();
      if (error) throw error;
      return row;
    }
    const row = {
      id: uuid(),
      user_id: userId,
      contact_name: data.contact_name,
      phone: data.phone,
      relationship: data.relationship,
      is_primary: Boolean(data.is_primary),
      created_at: now(),
    };
    ensureStore().contacts.set(row.id, row);
    return row;
  },

  async updateContact(userId, contactId, patch) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('trusted_contacts').update(patch)
        .eq('id', contactId).eq('user_id', userId).select().single();
      if (error) throw error;
      return data;
    }
    const c = ensureStore().contacts.get(contactId);
    if (!c || c.user_id !== userId) return null;
    Object.assign(c, patch);
    return c;
  },

  async deleteContact(userId, contactId) {
    if (capabilities.supabase) {
      const { error } = await getSupabase()
        .from('trusted_contacts').delete()
        .eq('id', contactId).eq('user_id', userId);
      if (error) throw error;
      return true;
    }
    const c = ensureStore().contacts.get(contactId);
    if (!c || c.user_id !== userId) return false;
    ensureStore().contacts.delete(contactId);
    return true;
  },

  // ---------- emergency incidents ----------
  async createIncident(userId, data) {
    if (capabilities.supabase) {
      const { data: row, error } = await getSupabase()
        .from('emergency_incidents').insert({
          user_id: userId,
          journey_id: data.journey_id ?? null,
          incident_type: data.incident_type,
          last_known_latitude: data.last_known_latitude ?? null,
          last_known_longitude: data.last_known_longitude ?? null,
          last_location_at: now(),
        }).select().single();
      if (error) throw error;
      return row;
    }
    const row = {
      id: uuid(),
      user_id: userId,
      journey_id: data.journey_id ?? null,
      incident_type: data.incident_type,
      status: 'active',
      last_known_latitude: data.last_known_latitude ?? null,
      last_known_longitude: data.last_known_longitude ?? null,
      last_location_at: now(),
      created_at: now(),
      resolved_at: null,
      share_token: uuid(),
    };
    ensureStore().incidents.set(row.id, row);
    return row;
  },

  async listIncidents(userId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('emergency_incidents').select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
    return rows(ensureStore().incidents)
      .filter((i) => i.user_id === userId)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  },

  async updateIncident(incidentId, patch) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('emergency_incidents').update(patch).eq('id', incidentId).select().single();
      if (error) throw error;
      return data;
    }
    const i = ensureStore().incidents.get(incidentId);
    if (!i) return null;
    Object.assign(i, patch);
    return i;
  },

  async getIncidentByToken(token) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('emergency_incidents').select('*').eq('share_token', token).maybeSingle();
      if (error) throw error;
      return data;
    }
    return rows(ensureStore().incidents).find((i) => i.share_token === token) || null;
  },

  async getProfile(userId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('profiles').select('id,full_name,phone').eq('id', userId).maybeSingle();
      if (error) throw error;
      return data;
    }
    return ensureStore().profiles.get(userId) || null;
  },

  async upsertProfile(userId, data) {
    if (capabilities.supabase) {
      const { error } = await getSupabase()
        .from('profiles').upsert({
          id: userId,
          full_name: data.full_name,
          email: data.email,
          phone: data.phone,
        });
      if (error) throw error;
      return true;
    }
    ensureStore().profiles.set(userId, {
      id: userId, ...data, created_at: now(),
    });
    return true;
  },

  // ---------- notifications ----------
  async addNotification(userId, data) {
    const payload = {
      user_id: userId,
      incident_id: data.incident_id ?? null,
      journey_id: data.journey_id ?? null,
      recipient: data.recipient,
      recipient_contact_id: data.recipient_contact_id ?? null,
      notification_type: data.notification_type,
      channel: data.channel,
      delivery_status: data.delivery_status,
      provider_response: data.provider_response ?? null,
    };
    if (capabilities.supabase) {
      const { error } = await getSupabase().from('notifications').insert(payload);
      if (error) throw error;
      return true;
    }
    ensureStore().notifications.get(userId) ??
      ensureStore().notifications.set(userId, []);
    ensureStore().notifications.get(userId).push({ id: uuid(), ...payload, created_at: now(), delivered_at: null });
    return true;
  },

  async listNotifications(userId) {
    if (capabilities.supabase) {
      const { data, error } = await getSupabase()
        .from('notifications').select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    }
    return ensureStore().notifications.get(userId) || [];
  },
};
