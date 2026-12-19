import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import {
  createJourney, listJourneys, journeyDetail, ingestLocation, completeJourney,
} from '../controllers/journeysController.js';
import {
  createIncident, listIncidents, incidentDetail, resolveIncident,
} from '../controllers/incidentsController.js';
import {
  listContacts, createContact, updateContact, deleteContact, sendTestNotification,
} from '../controllers/contactsController.js';
import {
  promptVerification, confirmVerification, missVerification,
} from '../controllers/verificationController.js';
import { guardianJourney, guardianIncident } from '../controllers/guardianController.js';
import { health, assessRaw, listNotifications } from '../controllers/systemController.js';

export const router = Router();

router.get('/health', health);

// Guardian access via unguessable share tokens (no location data is exposed
// through any unauthenticated query other than these token-gated endpoints).
// Registered BEFORE the authenticated /api mount so the bearer-token
// middleware never intercepts token-gated guardian requests.
router.get('/api/guardian/journey/:token', guardianJourney);
router.get('/api/guardian/incident/:token', guardianIncident);

// Authenticated passenger API.
const api = Router();
api.use(requireAuth, rateLimit);

api.get('/journeys', listJourneys);
api.post('/journeys', createJourney);
api.get('/journeys/:id', journeyDetail);
api.post('/journeys/:id/location', ingestLocation);
api.post('/journeys/:id/complete', completeJourney);
api.post('/journeys/:id/verification/prompt', promptVerification);
api.post('/journeys/:id/verification/confirm', confirmVerification);
api.post('/journeys/:id/verification/missed', missVerification);

api.get('/contacts', listContacts);
api.post('/contacts', createContact);
api.patch('/contacts/:id', updateContact);
api.delete('/contacts/:id', deleteContact);
api.post('/contacts/:id/test-notification', sendTestNotification);

api.post('/incidents', createIncident);
api.get('/incidents', listIncidents);
api.get('/incidents/:id', incidentDetail);
api.post('/incidents/:id/resolve', resolveIncident);

api.get('/notifications', listNotifications);
api.post('/risk/assess', assessRaw);

router.use('/api', api);
