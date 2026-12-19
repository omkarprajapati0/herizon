# HERIZON

**Her Journey. Her Freedom. Her Safety.** — Team *Accidental Engineers*

HERIZON is an AI-powered women's travel-safety platform for taxi, Uber, Ola,
auto and other road journeys. It monitors each trip end to end, scores risk
from multiple explainable signals, verifies discreetly, and escalates to a
guardian network only when the signals justify it — without depending on any
official cab-platform API.

## Repository layout

```
HERIZON/
  mobile/      Expo app (React Native, JavaScript, NativeWind, Reanimated,
               react-navigation, react-native-maps, Supabase Auth)
  backend/     Node.js + Express REST API (journeys, monitoring, incidents,
               notifications, guardian tokens)
  ai-engine/   FastAPI deterministic risk/anomaly service (Python)
  supabase/    migrations: schema + constraints, RLS policies, demo seed
  docs/        ARCHITECTURE.md, DEMO_SCRIPT.md, TEST_SCENARIOS.md
  DEVELOPMENT_PROGRESS.md
  .env.example
```

## Modules implemented

Authentication, passenger dashboard, journey management, GPS monitoring, route
deviation detection, multi-signal AI risk assessment, safety verification with
reminder/countdown escalation, silent SOS + fake emergency PIN, emergency
response with guardian dispatch and 112 dialing, guardian network (CRUD,
primary contacts, test notifications, token-gated snapshots), notification
centre with true delivery statuses, incident history/evidence timelines,
settings/privacy/consent surfaces, offline queue with reconnect sync, and a
labelled demo scenario controller for all five judging scenarios.

## Install and run

Prerequisites: Node ≥ 20, Python ≥ 3.11, and the Expo toolchain for device runs.

### Backend

```bash
cd backend
cp .env.example .env      # fill credentials when you have them
npm install
npm run dev                # http://localhost:8080  (DEMO_MODE=true works out of the box)
npm test                  # API + risk engine + geometry suites
```

### AI engine

```bash
cd ai-engine
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt
./.venv/bin/uvicorn app.main:app --port 8001
python3 -m unittest discover    # core scoring tests
```

Point `backend/.env` `AI_ENGINE_URL=http://localhost:8001` to make the Node
backend use the FastAPI service; it otherwise uses its identical JS mirror.

### Mobile

```bash
cd mobile
npm install
npm run check             # parse-checks all sources
npx expo start            # Expo Go (iOS) or a dev build
npx expo run:android      # native Android build (set the Google Maps key first)
npx expo run:ios          # native iOS build
```

Runtime configuration lives in `mobile/app.json` under `expo.extra`:
`supabaseUrl`, `supabaseAnonKey`, `apiBaseUrl`, `demoMode`. Nothing secret ever
ships in the app: the backend owns the service-role key, FCM/SMS credentials
and the Google Maps key.

### Supabase

Apply `supabase/migrations/0001_init.sql`, then `0002_rls.sql`, then (demo
projects only) `0003_seed_demo.sql` via the SQL editor or `supabase db push`.
RLS is enforced for every table; guardian location access exists solely through
the `guardian_journey_snapshot` / `guardian_incident_snapshot` token-gated
functions.

## Demo mode and the five scenarios

With no credentials configured, the app and backend run a clearly-labelled
demo layer: simulated GPS playback, simulated guardian notifications, and a
scenario controller under Profile → Demo scenarios (also linked from the home
dashboard). Every simulated event renders with an explicit SIMULATED/demo
label. Walkthrough: `docs/DEMO_SCRIPT.md`; scenario matrix:
`docs/TEST_SCENARIOS.md`.

## Credentials checklist

- Supabase project URL + anon key (mobile) and service-role key (backend only)
- Google Maps key with Directions API enabled (backend) and Maps SDK for
  Android (mobile dev builds)
- Firebase Cloud Messaging server key (backend push channel)
- Optional SMS gateway credentials (backend SMS channel)

Until a channel is configured, its delivery records report the real status
(failed / not configured) — the app never claims a dispatch that did not
happen.

## Honest limitations

- Risk scores are configurable heuristics with an explainable signal
  breakdown; HERIZON does not claim to know that a crime is or is not
  occurring.
- Background location obeys OS permissions, battery optimisation and app
  lifetime; the privacy screens state these bounds instead of promising
  uninterrupted tracking.
- Without a Directions key, deviation checks run against a simplified
  start-to-destination corridor with widened thresholds.
- No audio recording, volume-button triggers or hidden microphone monitoring
  is implemented or claimed.
# herizon
