const R = 6371000;

const toRad = (deg) => (deg * Math.PI) / 180;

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
  return Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy));
}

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

export function mapsLink(lat, lng) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

// Journey rows may store the planned corridor as an array of points or a JSON
// string shaped {source, points} (the backend storage format).
export function parseRoutePolyline(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.points)) return parsed.points;
  } catch {
    return null;
  }
  return null;
}
