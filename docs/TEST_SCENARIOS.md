# HERIZON Test Scenarios

## Automated (run in this repository)

| Suite | Command | Covers |
| --- | --- | --- |
| Backend API + risk engine + geometry | `cd backend && npm test` | Auth gate, journey lifecycle, deviation detection, verification timeline, incident creation/resolution, guardian token access, honest capability reporting, risk levels A/B/C, manual SOS forcing critical |
| AI engine core | `cd ai-engine && python3 -m unittest discover` | Same scenario matrix in Python, anomaly endpoint contract, empty inputs |
| Mobile sources | `cd mobile && npm run check` | Babel parse of all 58 source files |
| Mobile bundle | `cd mobile && npx expo export --platform ios --output-dir /tmp/herizon-export` | Full Metro bundle incl. NativeWind, Reanimated, react-native-maps and every screen |

Current status: all suites pass in this environment.

## Manual / device scenarios

Run each judge scenario through Profile → Demo scenarios (DemoPanel):

1. Normal journey — start a journey, watch timer/distance/risk stay LOW, confirm
   safe arrival; journey lands in history with a full timeline.
2. Route deviation — enable the deviation modifier; monitoring climbs to
   MEDIUM with an explainable `route_deviation` signal and the discreet
   verification prompt appears.
3. No passenger response — enable deviation + stop, ignore the prompt; after the
   reminder and the 90-second countdown the app records the missed check-in,
   creates an `escalated_no_response` incident and shows guardian dispatch.
4. Manual silent SOS — use the discreet silent SOS path or the emergency fake
   PIN; the emergency console shows the incident, last known location with a
   Maps link, guardian list and one-tap 112 dialing.
5. Internet interruption — enable the offline modifier; the map keeps the last
   known position, updates queue locally (visible in Alerts), and reconnecting
   drains the queue.

Each simulated event renders with an explicit SIMULATED / demo label; real GPS
fixes are labelled as device GPS.
