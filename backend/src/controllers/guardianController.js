import { repo } from '../services/repository.js';
import { getSupabase } from '../services/supabase.js';
import { capabilities } from '../config/env.js';
import { haversineM } from '../services/geo.js';

// Guardian-facing endpoints. Access is authorized by a per-journey /
// per-incident unguessable share token. These are the ONLY endpoints that
// expose any location data outside the passenger's own authenticated session,
// and they expose it solely to token holders the passenger chose to notify.

function locationRecord(lastLoc) {
  if (!lastLoc) return null;
  return {
    latitude: lastLoc.latitude,
    longitude: lastLoc.longitude,
    recordedAt: lastLoc.recorded_at ?? null,
    mapsLink: `https://www.google.com/maps?q=${lastLoc.latitude},${lastLoc.longitude}`,
  };
}

export async function guardianJourney(req, res) {
  const { token } = req.params;
  if (capabilities.supabase) {
    const { data, error } = await getSupabase()
      .rpc('guardian_journey_snapshot', { p_token: token });
    if (error) return res.status(500).json({ error: 'snapshot unavailable' });
    if (!data) return res.status(404).json({ error: 'invalid or expired guardian link' });
    return res.json(data);
  }
  const j = await repo.getJourneyByToken(token);
  if (!j) return res.status(404).json({ error: 'invalid or expired guardian link' });
  const locations = await repo.listLocations(j.id);
  const last = locations.length ? locations[locations.length - 1] : null;
  const incidents = await repo.listIncidents(j.user_id);
  const active = incidents.find(
    (i) => i.journey_id === j.id && i.status === 'active',
  );
  const profile = await repo.getProfile(j.user_id);
  return res.json({
    passenger_name: profile?.full_name || 'HERIZON passenger',
    journey: {
      destination: j.destination,
      transport_type: j.transport_type,
      driver_name: j.driver_name ?? null,
      vehicle_number: j.vehicle_number ?? null,
      started_at: j.started_at,
      status: j.status,
    },
    last_location: locationRecord(last),
    last_location_at: last?.recorded_at ?? null,
    emergency: active
      ? { active: true, incident_type: active.incident_type, created_at: active.created_at }
      : null,
  });
}

export async function guardianIncident(req, res) {
  const { token } = req.params;
  const incident = await repo.getIncidentByToken(token);
  if (!incident) return res.status(404).json({ error: 'invalid or expired guardian link' });
  const journey = incident.journey_id ? await repo.getJourney(incident.journey_id) : null;
  let lastLoc = incident.last_known_latitude != null
    ? { latitude: incident.last_known_latitude, longitude: incident.last_known_longitude, recorded_at: incident.last_location_at }
    : null;
  if (journey) {
    const locations = await repo.listLocations(journey.id);
    if (locations.length) {
      const last = locations[locations.length - 1];
      const distance = lastLoc
        ? haversineM(
          { latitude: lastLoc.latitude, longitude: lastLoc.longitude },
          { latitude: last.latitude, longitude: last.longitude },
          )
        : Infinity;
      if (distance > 50) {
        lastLoc = { ...last, latitude: last.latitude, longitude: last.longitude };
      }
    }
  }
  const profile = await repo.getProfile(incident.user_id);
  return res.json({
    passenger_name: profile?.full_name || 'HERIZON passenger',
    passenger_phone: profile?.phone ?? null,
    incident_type: incident.incident_type,
    status: incident.status,
    last_known_location: locationRecord(lastLoc),
    created_at: incident.created_at,
    journey: journey
      ? {
        destination: journey.destination,
        transport_type: journey.transport_type,
        driver_name: journey.driver_name ?? null,
        vehicle_number: journey.vehicle_number ?? null,
        started_at: journey.started_at,
      }
      : null,
  });
}
