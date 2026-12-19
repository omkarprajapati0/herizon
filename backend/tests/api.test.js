import test from 'node:test';
import assert from 'node:assert/strict';

process.env.RUN_API_TESTS = 'true';
process.env.DEMO_MODE = 'true';
process.env.AI_ENGINE_URL = '';
process.env.SUPABASE_URL = '';
process.env.SUPABASE_SERVICE_ROLE_KEY = '';
process.env.GOOGLE_MAPS_API_KEY = '';

const { default: app } = await import('../src/server.js');

const base = await new Promise((resolve, reject) => {
  const server = app.listen(0, () => resolve(server));
  server.on('error', reject);
});
const url = (p) => `http://127.0.0.1:${base.address().port}${p}`;
const auth = { Authorization: 'Bearer demo', 'Content-Type': 'application/json' };

test.after(() => base.close());

async function post(path, body) {
  const res = await fetch(url(path), { method: 'POST', headers: auth, body: JSON.stringify(body || {}) });
  return { status: res.status, body: await res.json() };
}
async function get(path) {
  const res = await fetch(url(path), { headers: auth });
  return { status: res.status, body: await res.json() };
}

test('health reports demo backend and missing credentials honestly', async () => {
  const res = await fetch(url('/health'));
  const health = await res.json();
  assert.equal(health.status, 'ok');
  assert.equal(health.demoMode, true);
  assert.equal(health.capabilities.sms, false);
});

test('rejects unauthenticated journey creation', async () => {
  const res = await fetch(url('/api/journeys'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(res.status, 401);
});

test('journey lifecycle: create, ingest, deviation detection, complete', async () => {
  const created = await post('/api/journeys', {
    startLocation: 'Home',
    startLatitude: 12.9600, startLongitude: 77.5900,
    destination: 'Office',
    destLatitude: 13.0200, destLongitude: 77.6400,
    transportType: 'uber',
    contactIds: [],
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.routeSource, 'simplified-no-api-key');
  const id = created.body.journey.id;

  // Contact CRUD used by the emergency flow.
  const contact = await post('/api/contacts', {
    contactName: 'Guardian', phone: '+919000000011', relationship: 'Sister', isPrimary: true,
  });
  assert.equal(contact.status, 201);
  const badContact = await post('/api/contacts', { contactName: 'X', phone: 'not-a-phone' });
  assert.equal(badContact.status, 400);

  // On-route fix stays low risk.
  const onRoute = await post(`/api/journeys/${id}/location`, {
    latitude: 12.9900, longitude: 77.6150, accuracy: 8,
  });
  assert.equal(onRoute.status, 200);
  assert.equal(onRoute.body.assessment.level, 'low');

  // Far-off-route fix raises deviation.
  const offRoute = await post(`/api/journeys/${id}/location`, {
    latitude: 12.9650, longitude: 77.6700, accuracy: 6,
  });
  assert.ok(offRoute.body.deviationM > 5000);

  // Verification timeline endpoints.
  assert.equal((await post(`/api/journeys/${id}/verification/prompt`)).status, 200);
  assert.equal((await post(`/api/journeys/${id}/verification/confirm`)).status, 200);
  assert.equal((await post(`/api/journeys/${id}/verification/missed`)).status, 200);

  // Emergency incident with guardian token access.
  const incident = await post('/api/incidents', {
    incidentType: 'fake_pin_sos', journeyId: id,
    latitude: 12.9650, longitude: 77.6700,
  });
  assert.equal(incident.status, 201);
  const token = incident.body.incident.share_token;

  const guardian = await fetch(url(`/api/guardian/incident/${token}`));
  assert.equal(guardian.status, 200);
  const snap = await guardian.json();
  assert.equal(snap.passenger_name, 'Demo Passenger');
  assert.ok(snap.last_known_location.mapsLink.includes('google.com/maps'));

  const badGuardian = await fetch(url('/api/guardian/incident/not-a-token'));
  assert.equal(badGuardian.status, 404);

  const detail = await get(`/api/incidents/${incident.body.incident.id}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.body.events.length >= 1);

  const resolved = await post(`/api/incidents/${incident.body.incident.id}/resolve`);
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.incident.status, 'resolved');

  const completed = await post(`/api/journeys/${id}/complete`);
  assert.equal(completed.status, 200);
  assert.equal(completed.body.journey.status, 'completed');

  const history = await get('/api/journeys');
  assert.equal(history.status, 200);
  assert.ok(history.body.journeys.some((j) => j.id === id));
});
