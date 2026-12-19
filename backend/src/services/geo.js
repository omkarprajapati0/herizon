// Geometry helpers shared by deviation detection and tests.

const R = 6371000; // Earth radius in metres.

export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineM(a, b) {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Distance (metres) from point p to segment a-b, equirectangular projection.
function distanceToSegmentM(p, a, b) {
  const latRef = toRad((a.latitude + b.latitude + p.latitude) / 3);
  const project = (pt) => ({
    x: toRad(pt.longitude) * Math.cos(latRef) * R,
    y: toRad(pt.latitude) * R,
  });
  const P = project(p);
  const A = project(a);
  const B = project(b);
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = A.x + t * dx;
  const cy = A.y + t * dy;
  return Math.hypot(P.x - cx, P.y - cy);
}

// Minimum distance (metres) from p to a polyline (array of {latitude,longitude}).
export function distanceToPolylineM(p, polyline) {
  if (!polyline || polyline.length === 0) return null;
  if (polyline.length === 1) return haversineM(p, polyline[0]);
  let min = Infinity;
  for (let i = 0; i < polyline.length - 1; i += 1) {
    const d = distanceToSegmentM(p, polyline[i], polyline[i + 1]);
    if (d < min) min = d;
  }
  return min;
}

// Decode a Google encoded polyline string into coordinate points (canonical
// algorithm: 5-bit chunks, continuation bit 0x20, zig-zag signed deltas).
export function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ latitude: lat * 1e-5, longitude: lng * 1e-5 });
  }
  return points;
}

// Simplified fallback route (used only when no Directions key is configured).
export function straightLineRoute(a, b, steps = 12) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    pts.push({
      latitude: a.latitude + (b.latitude - a.latitude) * t,
      longitude: a.longitude + (b.longitude - a.longitude) * t,
    });
  }
  return pts;
}
