import { repo } from '../services/repository.js';
import { planRoute } from '../services/directions.js';
import { haversineM, distanceToPolylineM } from '../services/geo.js';
import { assess } from '../services/aiEngine.js';
import { thresholds } from '../config/thresholds.js';
import { dispatch, buildJourneyStartedMessage } from '../services/notifier.js';
import {
  bad, isString, isCoord, TRANSPORT_TYPES,
} from '../middleware/validate.js';

function parseRoute(journey) {
  const raw = journey?.route_polyline;
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) return { source: 'google-directions', points: parsed };
    if (parsed && Array.isArray(parsed.points)) {
      return { source: parsed.source || 'google-directions', points: parsed.points };
    }
  } catch {
    return null;
  }
  return null;
}

function elapsedSec(journey) {
  const start = new Date(journey.started_at).getTime();
  return Math.max(0, Math.round((Date.now() - start) / 1000));
}

function stationaryMinutes(locations, latest) {
  // Minutes since the journey was last meaningfully in motion relative to the
  // newest fix: walk backwards while fixes stayed within a small radius.
  if (locations.length === 0) return 0;
  const anchor = latest;
  let idx = locations.length - 1;
  while (idx >= 0) {
    const p = locations[idx];
    const moved = haversineM(p, anchor);
    if (moved > 100) break;
    idx -= 1;
  }
  const lastMoving = locations[idx + 1] ?? locations[0];
  const anchorTime = latest.recorded_at ? new Date(latest.recorded_at).getTime() : Date.now();
  const baseTime = lastMoving.recorded_at ? new Date(lastMoving.recorded_at).getTime() : anchorTime;
  return Math.max(0, (anchorTime - baseTime) / 60000);
}

export async function createJourney(req, res) {
  const b = req.body || {};
  if (!isString(b.startLocation)) return bad(res, 'startLocation is required');
  if (!isString(b.destination)) return bad(res, 'destination is required');
  if (!TRANSPORT_TYPES.includes(b.transportType)) {
    return bad(res, `transportType must be one of: ${TRANSPORT_TYPES.join(', ')}`);
  }
  if (!isCoord(b.startLatitude) || !isCoord(b.startLongitude)) {
    return bad(res, 'start coordinates are required for route monitoring');
  }
  if (!isCoord(b.destLatitude) || !isCoord(b.destLongitude)) {
    return bad(res, 'destination coordinates are required for route monitoring');
  }
  if (!Array.isArray(b.contactIds)) return bad(res, 'contactIds must be an array');

  let plan;
  try {
    plan = await planRoute(
      { latitude: b.startLatitude, longitude: b.startLongitude },
      { latitude: b.destLatitude, longitude: b.destLongitude },
    );
  } catch (err) {
    return res.status(502).json({ error: `route planning failed: ${err.message}` });
  }

  const journey = await repo.createJourney(req.userId, {
    startLocation: b.startLocation,
    startLatitude: b.startLatitude,
    startLongitude: b.startLongitude,
    destination: b.destination,
    destLatitude: b.destLatitude,
    destLongitude: b.destLongitude,
    transportType: b.transportType,
    driverName: b.driverName ?? null,
    vehicleNumber: b.vehicleNumber ?? null,
    contactIds: b.contactIds,
    routePolyline: JSON.stringify({ source: plan.source, points: plan.polyline }),
    routeSource: plan.source,
    expectedDurationSec: plan.expectedDurationSec ?? b.expectedDurationSec ?? null,
  });

  await repo.addRiskEvent(journey.id, {
    event_type: 'journey_started',
    risk_score: 0,
    risk_level: 'low',
    description: `Journey started towards ${b.destination}`,
    signals: [{ signal: 'journey_started', contribution: 0, detail: plan.source }],
  });

  const contacts = (await repo.listContacts(req.userId))
    .filter((c) => b.contactIds.includes(c.id));
  if (contacts.length > 0) {
    const profile = await repo.getProfile(req.userId);
    const message = buildJourneyStartedMessage({
      passengerName: profile?.full_name || 'A HERIZON passenger',
      journey,
      journeyToken: journey.share_token,
    });
    const results = await dispatch(req.userId, contacts, {
      type: 'journey_started',
      message,
      journeyId: journey.id,
      channel: 'sms',
    });
    return res.status(201).json({
      journey,
      routeSource: plan.source,
      expectedDurationSec: plan.expectedDurationSec ?? null,
      notified: results,
    });
  }
  return res.status(201).json({ journey, routeSource: plan.source, notified: [] });
}

export async function listJourneys(req, res) {
  const journeys = await repo.listJourneys(req.userId);
  return res.json({ journeys });
}

export async function journeyDetail(req, res) {
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  const [events, locations] = await Promise.all([
    repo.listRiskEvents(journey.id),
    repo.listLocations(journey.id),
  ]);
  return res.json({ journey, events, locations });
}

export async function ingestLocation(req, res) {
  const b = req.body || {};
  if (!isCoord(b.latitude) || !isCoord(b.longitude)) {
    return bad(res, 'latitude and longitude are required numbers');
  }
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  if (journey.status !== 'active') return bad(res, 'journey is not active');

  const locations = await repo.listLocations(journey.id);
  const latest = {
    latitude: b.latitude,
    longitude: b.longitude,
    accuracy: b.accuracy ?? null,
    recorded_at: b.recordedAt ? new Date(b.recordedAt).toISOString() : new Date().toISOString(),
  };

  const destination = {
    latitude: journey.dest_latitude,
    longitude: journey.dest_longitude,
  };
  const nearDestinationM = journey.dest_latitude != null
    ? haversineM(latest, destination)
    : null;
  const route = parseRoute(journey);
  // Without real Directions geometry the straight-line route is only an
  // approximation, so widen the significant-deviation threshold.
  const deviationScale = route?.source === 'simplified-no-api-key' ? 1.8 : 1;
  const deviationM = route ? distanceToPolylineM(latest, route.points) : null;

  const assessment = await assess({
    deviationM: deviationM === null ? null : deviationM * deviationScale,
    nearDestinationM,
    stationaryMin: stationaryMinutes(locations, latest),
    elapsedSec: elapsedSec(journey),
    expectedDurationSec: journey.expected_duration_seconds ?? null,
    gpsGapMin: typeof b.gpsGapMin === 'number' && b.gpsGapMin >= 0 ? b.gpsGapMin : null,
    missedCheckins: typeof b.missedCheckins === 'number' ? Math.max(0, b.missedCheckins) : 0,
    manualEmergency: false,
  });

  await repo.addLocation(journey.id, latest);

  const events = await repo.listRiskEvents(journey.id);
  const latestEvent = events[0];
  const significantDeviation = deviationM !== null &&
    deviationM * deviationScale >= thresholds.deviation.significantM;
  if (significantDeviation && latestEvent?.event_type !== 'route_deviation') {
    await repo.addRiskEvent(journey.id, {
      event_type: 'route_deviation',
      risk_score: assessment.score,
      risk_level: assessment.level,
      description: `Position ${Math.round(deviationM * deviationScale)} m off the planned route`,
      signals: assessment.signals,
    });
  } else if (!significantDeviation && latestEvent?.event_type === 'route_deviation') {
    // Deviation resolved: record recovery for the timeline.
    await repo.addRiskEvent(journey.id, {
      event_type: 'risk_level_changed',
      risk_score: assessment.score,
      risk_level: assessment.level,
      description: 'Back on the planned route corridor',
      signals: assessment.signals,
    });
  }
  const lastLevelEvent = events.find((e) => e.event_type === 'risk_level_changed');
  if ((lastLevelEvent?.risk_level || 'low') !== assessment.level) {
    await repo.addRiskEvent(journey.id, {
      event_type: 'risk_level_changed',
      risk_score: assessment.score,
      risk_level: assessment.level,
      description: `Risk level changed to ${assessment.level} (${assessment.score}/100)`,
      signals: assessment.signals,
    });
  }

  const nearDestination = nearDestinationM !== null &&
    nearDestinationM <= thresholds.duration.nearDestinationM;

  return res.json({
    journeyId: journey.id,
    assessment,
    deviationM: deviationM === null ? null : Math.round(deviationM * deviationScale),
    nearDestinationM: nearDestinationM === null ? null : Math.round(nearDestinationM),
    nearDestination,
    stationaryMin: Math.round(stationaryMinutes(locations, latest)),
    promptVerification: assessment.level === 'medium' || assessment.level === 'high',
    recordedAt: latest.recorded_at,
  });
}

export async function completeJourney(req, res) {
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  // A journey in 'emergency' status may still be closed explicitly once the
  // passenger confirms safe arrival after the incident is resolved.
  if (!['active', 'emergency'].includes(journey.status)) {
    return bad(res, 'journey is not active');
  }
  const endedAt = new Date().toISOString();
  const updated = await repo.updateJourney(journey.id, { status: 'completed', ended_at: endedAt });
  await repo.addRiskEvent(journey.id, {
    event_type: 'journey_completed',
    risk_score: 0,
    risk_level: 'low',
    description: 'Passenger confirmed safe arrival',
    signals: null,
  });
  return res.json({ journey: updated });
}
