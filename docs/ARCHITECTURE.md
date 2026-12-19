# HERIZON Architecture

## Layout

```
HERIZON/
  mobile/      Expo (React Native, JavaScript) passenger app
  backend/     Node.js + Express REST API (service-role Supabase access)
  ai-engine/   Python FastAPI risk/anomaly service
  supabase/    Migrations: schema, RLS policies, demo seed
  docs/        Architecture, demo script, test scenarios
```

## Modules

| Module | Owner | Notes |
| --- | --- | --- |
| Authentication | mobile `services/authService.js` | Supabase Auth; labelled local demo session fallback |
| Passenger dashboard | mobile `screens/HomeDashboard.js` | Safety status model, start-CTA, SOS, summaries |
| Journey management | backend `controllers/journeysController.js`, mobile `screens/StartJourney.js` | Journey records, guardians to notify, expected duration |
| GPS monitoring | mobile `services/locationService.js` | Expo Location foreground watch + optional background task |
| Route deviation | backend `services/geo.js`, `directions.js` | Directions polyline geometry, distance-to-route, thresholds |
| AI risk assessment | `ai-engine/app/core.py`, backend `services/riskEngine.js`, mobile `utils/localRisk.js` | One deterministic rule set mirrored across all three tiers |
| Safety verification | mobile monitor hook + backend `controllers/verificationController.js` | Prompt → reminder → countdown → escalation |
| Emergency response | backend `controllers/incidentsController.js`, mobile `screens/EmergencyMode.js` | Incident record, guardian dispatch, 112 dialer, timeline |
| Guardian network | backend `controllers/guardianController.js`, mobile `screens/TrustedContacts.js` | Token-gated snapshot endpoints + CRUD + test notifications |
| Notifications | backend `services/notifier.js`, mobile `services/notificationService.js` | FCM/SMS adapters with true delivery statuses |
| Incident history | mobile `screens/JourneyHistory.js`, `IncidentDetails.js` | Evidence timelines per journey/incident |
| Settings & privacy | mobile `screens/Settings.js`, `PrivacyPermissions.js` | Consent, permissions, capability reporting, retention notes |
| Offline support | mobile `services/offlineQueue.js` | Ordered local queue drained on reconnect |

## Risk engine contract

Inputs: `deviationM`, `nearDestinationM`, `stationaryMin`, `elapsedSec`,
`expectedDurationSec`, `gpsGapMin`, `missedCheckins`, `manualEmergency`.
Output: `{ score: 0-100, level: low|medium|high|critical, signals: [{signal,
detail, contribution}] }`. Every level maps to an action: continue monitoring,
discreet verification prompt, escalated verification, or emergency escalation.
The same weights live in `backend/src/config/thresholds.js`,
`ai-engine/app/core.py` and `mobile/src/utils/localRisk.js` — change them in
all three places (a single shared config is the obvious post-hackathon cleanup).

## Security model

- Mobile holds only the Supabase URL + anon key; RLS scopes every table to the
  owning session.
- The service-role key exists only in `backend/.env`.
- Guardian access to any location data requires an unguessable per-journey or
  per-incident share token and returns a minimal snapshot payload.
- Backend verifies Supabase bearer tokens itself, rate-limits per identity and
  validates all request bodies; `DEMO_MODE=true` additionally gates every
  labelled demo behaviour.
