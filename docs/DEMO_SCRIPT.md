# HERIZON Demo Script (36-hour judging run)

Setup before the demo:

```
# terminal 1
cd backend && cp .env.example .env   # leave DEMO_MODE=true, credentials empty
npm install && npm run dev

# terminal 2
cd ai-engine && python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
./.venv/bin/uvicorn app.main:app --port 8001

# terminal 3
cd mobile && npx expo start
```

Sign in with the labelled demo session (demo@herizon.app / herizon-demo) or
create an account — both paths work in demo mode.

1. Dashboard walkthrough (60s): safety status model, START SAFE JOURNEY CTA,
   guardian summary, recent journeys, quick links.
2. Add two guardians (30s): Guardians tab, add form, primary toggle.
3. Scenario 1 (60s): start a journey to the office; open live monitoring; show
   timer, remaining distance, LOW risk with engine label; end with
   "I HAVE ARRIVED SAFELY".
4. Scenario 2 (60s): start a new journey, enable the deviation modifier in
   DemoPanel, return to Active Journey; risk climbs to MEDIUM with the
   `route_deviation` contribution visible; the discreet "Everything okay?"
   prompt appears; answer I'M SAFE to clear it.
5. Scenario 3 (90s+): enable deviation + stop, start a journey, ignore the
   prompt; show the reminder, the countdown expiring, the automatic emergency
   incident, guardian notification records (labelled simulated) and the
   incident timeline; resolve with "I AM SAFE".
6. Scenario 4 (40s): open Safety PIN, configure normal + emergency PINs, then
   enter the emergency PIN — the unlock looks normal while the emergency
   console silently opens with location sharing; demonstrate 112 one-tap call
   screen (cancel the call).
7. Scenario 5 (40s): enable the offline modifier; show last-known position on
   the map, queued operations in Alerts, then reconnect and drain the queue.
8. Close (30s): Incident timelines under Journeys, capability honesty screen in
   Settings (Supabase/Directions/FCM/SMS configured vs not), About HERIZON.

Honest closing line: risk scoring is an explainable heuristic aid, and real
guardian dispatch activates the moment FCM/SMS credentials are configured.
