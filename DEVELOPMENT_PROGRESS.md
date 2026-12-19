# HERIZON — Development Progress

Team: Accidental Engineers — Her Journey. Her Freedom. Her Safety.

## Status legend
- [x] Complete and verified where possible in this environment
- [~] Implemented, verification requires credentials or a device
- [ ] Not started

## Completed modules
- [x] Repository structure and documentation baseline
- [x] Supabase schema, constraints, indexes, RLS policies, guardian snapshot RPC
- [x] Backend REST API (auth gate, journeys, location ingest + deviation
      detection, risk events, verification timeline, incidents, contacts,
      notifications, guardian tokens, rate limiting, validation)
- [x] Deterministic explainable risk engine mirrored across backend (JS),
      FastAPI service (Python) and mobile fallback, with tests
- [x] Mobile app: design system, navigation, all 19 required screens plus the
      safety-PIN and demo-scenario surfaces, services, offline queue
- [x] Silent SOS + fake emergency PIN with neutral on-screen outcome
- [x] Demo mode scenario controller (5 judging scenarios)
- [x] Automated suites green: backend 13/13, AI engine 8/8, mobile source
      parse 0 failures, full Metro iOS bundle export succeeds

## Pending modules / verification requiring external resources
- [~] Supabase cloud project provisioning and running migrations (needs account)
- [~] Google Directions API + Maps SDK keys (needs billing-enabled project)
- [~] FCM server key + device push permissions (needs Firebase project)
- [~] SMS gateway credentials (optional; native call fallback implemented)
- [~] On-device run: Android dev build and iOS Expo Go / dev build
- [~] Background location behaviour on physical devices (OS-specific limits documented)

## Known limitations (deliberate, honest)
- Route deviation detection uses Directions API polyline geometry when a key is
  configured; without a key the app computes a simplified route from start and
  destination points and deviation thresholds are widened accordingly.
- Notifications are dispatched only through configured channels (FCM push,
  SMS gateway). Delivery status reflects provider response; nothing is simulated
  as delivered in real mode. Demo mode shows clearly labelled simulated events.
- Background location tracking is bounded by OS permissions, battery
  optimisation and app lifetime. The app surfaces these limitations to the
  user instead of promising uninterrupted tracking.
- No audio recording, no volume-button triggers, no hidden microphone
  monitoring is claimed or implemented.
- Risk scores are configurable heuristic signals, not a claim that a crime is
  or is not occurring.

## Required API credentials checklist
- [ ] Supabase URL + anon key + service role key
- [ ] Google Maps API key (Directions + Maps SDK for Android)
- [ ] Firebase Cloud Messaging server key
- [ ] Optional SMS gateway credentials

## Testing status
- Backend: `npm test` in backend/ — 13/13 automated tests passing (routes,
  risk engine scenarios A/B/C, geometry/polyline decoding, guardian tokens)
- AI engine: `python3 -m unittest discover` in ai-engine/ — 8/8 passing;
  FastAPI service booted and `/health`, `/risk/assess`, `/anomaly/detect`
  exercised live
- Mobile: `npm run check` parses all 58 source files (0 failures) and a full
  Metro iOS bundle export succeeds (1541 modules) — on-device scenario
  walkthroughs documented in docs/DEMO_SCRIPT.md
- Guardian snapshot SQL and the demo seed require a provisioned Supabase
  project to execute; syntax reviewed, execution pending credentials
