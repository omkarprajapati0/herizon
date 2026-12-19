import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineM, distanceToPolylineM, decodePolyline, straightLineRoute,
} from '../src/services/geo.js';

test('haversine computes sane distances', () => {
  const d = haversineM(
    { latitude: 12.9716, longitude: 77.5946 },
    { latitude: 12.9716, longitude: 77.6046 },
  );
  assert.ok(d > 900 && d < 1300, `unexpected ${d}`);
});

test('point on the route has near-zero deviation', () => {
  const route = straightLineRoute(
    { latitude: 12.96, longitude: 77.59 },
    { latitude: 13.02, longitude: 77.64 },
  );
  const mid = route[6];
  const d = distanceToPolylineM(mid, route);
  assert.ok(d < 5, `unexpected ${d}`);
});

test('point far off the route reports large deviation', () => {
  const route = straightLineRoute(
    { latitude: 12.96, longitude: 77.59 },
    { latitude: 13.02, longitude: 77.64 },
  );
  const d = distanceToPolylineM({ latitude: 12.96, longitude: 78.10 }, route);
  assert.ok(d > 40000);
});

test('google polyline decoding round-trips bengaluru coordinates', () => {
  // Reference encoding of (12.97160, 77.59460) at 1e-5 precision.
  const points = decodePolyline('oodnAgerxM');
  assert.ok(Math.abs(points[0].latitude - 12.9716) < 1e-4);
  assert.ok(Math.abs(points[0].longitude - 77.5946) < 1e-4);
});
