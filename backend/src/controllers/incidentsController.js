import { repo } from '../services/repository.js';
import { dispatch, buildEmergencyMessage } from '../services/notifier.js';
import { bad, isCoord, INCIDENT_TYPES } from '../middleware/validate.js';

export async function createIncident(req, res) {
  const b = req.body || {};
  if (!INCIDENT_TYPES.includes(b.incidentType)) {
    return bad(res, `incidentType must be one of: ${INCIDENT_TYPES.join(', ')}`);
  }
  let journey = null;
  if (b.journeyId) {
    journey = await repo.getJourney(b.journeyId);
    if (!journey || journey.user_id !== req.userId) {
      return res.status(404).json({ error: 'journey not found' });
    }
  }
  if (b.latitude !== undefined && !isCoord(b.latitude)) return bad(res, 'invalid latitude');
  if (b.longitude !== undefined && !isCoord(b.longitude)) return bad(res, 'invalid longitude');

  const lastLocations = journey ? await repo.listLocations(journey.id) : [];
  const last = lastLocations.length
    ? lastLocations[lastLocations.length - 1]
    : null;
  const lat = b.latitude ?? last?.latitude ?? null;
  const lng = b.longitude ?? last?.longitude ?? null;

  const incident = await repo.createIncident(req.userId, {
    journey_id: journey?.id ?? null,
    incident_type: b.incidentType,
    last_known_latitude: lat,
    last_known_longitude: lng,
  });

  if (journey) {
    await repo.addRiskEvent(journey.id, {
      event_type: b.incidentType === 'fake_pin_sos' ? 'fake_pin_sos' : 'silent_sos',
      risk_score: 100,
      risk_level: 'critical',
      description: `Emergency activated via ${b.incidentType.replace(/_/g, ' ')}`,
      signals: [{ signal: 'manual_emergency', contribution: 100, detail: b.incidentType }],
    });
  }

  const profile = await repo.getProfile(req.userId);
  const contacts = await repo.listContacts(req.userId);
  const notifyList = journey && Array.isArray(journey.contacts_to_notify) && journey.contacts_to_notify.length
    ? contacts.filter((c) => journey.contacts_to_notify.includes(c.id))
    : contacts;

  const message = buildEmergencyMessage({
    passengerName: profile?.full_name || 'A HERIZON passenger',
    incidentType: incident.incident_type,
    location: lat != null && lng != null ? { latitude: lat, longitude: lng } : null,
    journey,
    createdAt: incident.created_at,
    incidentToken: incident.share_token,
  });

  const notified = await dispatch(req.userId, notifyList, {
    type: 'emergency',
    message,
    journeyId: journey?.id ?? null,
    incidentId: incident.id,
    channel: 'sms',
  });

  if (journey && journey.status === 'active') {
    await repo.updateJourney(journey.id, { status: 'emergency' });
  }

  return res.status(201).json({
    incident,
    guardianLink: `/api/guardian/incident/${incident.share_token}`,
    notified,
  });
}

export async function listIncidents(req, res) {
  return res.json({ incidents: await repo.listIncidents(req.userId) });
}

export async function incidentDetail(req, res) {
  const incidents = await repo.listIncidents(req.userId);
  const incident = incidents.find((i) => i.id === req.params.id);
  if (!incident) return res.status(404).json({ error: 'incident not found' });
  const journey = incident.journey_id ? await repo.getJourney(incident.journey_id) : null;
  const events = journey ? await repo.listRiskEvents(journey.id) : [];
  return res.json({ incident, journey, events });
}

export async function resolveIncident(req, res) {
  const incidents = await repo.listIncidents(req.userId);
  const incident = incidents.find((i) => i.id === req.params.id);
  if (!incident) return res.status(404).json({ error: 'incident not found' });
  const resolvedAt = new Date().toISOString();
  const updated = await repo.updateIncident(incident.id, { status: 'resolved', resolved_at: resolvedAt });
  // The journey stays in 'emergency' status until the passenger explicitly
  // confirms safe arrival through the complete endpoint; that confirmation is
  // the authoritative journey end on the timeline.
  return res.json({ incident: updated });
}
