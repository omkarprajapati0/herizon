import { config, capabilities } from '../config/env.js';
import { decodePolyline, straightLineRoute } from './geo.js';

// Google Routes API client. When no key is configured we return a
// clearly-labelled simplified straight-line route so the app can still run;
// deviation thresholds are widened by the caller in that case.

export async function planRoute(start, destination) {
  if (!capabilities.directions) {
    return {
      source: 'simplified-no-api-key',
      polyline: straightLineRoute(start, destination),
      expectedDurationSec: null,
      distanceM: null,
    };
  }
  const waypoint = ({ latitude, longitude }) => ({ location: { latLng: { latitude, longitude } } });
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': config.googleMapsApiKey,
      'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
    },
    body: JSON.stringify({
      origin: waypoint(start),
      destination: waypoint(destination),
      travelMode: 'DRIVE',
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Google Routes status ${res.status}`);
  const route = (await res.json()).routes?.[0];
  const encodedPolyline = route?.polyline?.encodedPolyline;
  if (!encodedPolyline) throw new Error('No driving route found');
  return {
    source: 'google-directions',
    polyline: decodePolyline(encodedPolyline),
    expectedDurationSec: route.duration ? Math.ceil(Number(route.duration.slice(0, -1))) : null,
    distanceM: route.distanceMeters ?? null,
    encodedPolyline,
  };
}
