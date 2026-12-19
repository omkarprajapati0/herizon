import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import * as dataService from '../services/dataService';
import { enqueueOp } from '../services/offlineQueue';
import { capabilities } from '../constants/config';
import { distanceToPolylineM, haversineM, parseRoutePolyline } from '../utils/geo';
import { DEMO_DEST } from '../constants/demoRoutes';

const TICK_MS = 3000;
const REMINDER_AFTER_SEC = 30;
const ESCALATE_AFTER_SEC = 90;

// Journey monitoring loop: pulls fixes (real GPS or labelled simulation),
// evaluates deviation against the planned route, keeps the explainable risk
// assessment current, drives verification prompts/reminders/escalation, and
// queues operations while offline.
export function useJourneyMonitor(navigate) {
  const app = useApp();
  const latest = useRef({ app, navigate });
  const journeyId = app.activeJourney?.id;
  // Monitor updates must never restart the polling clock.
  useEffect(() => {
    latest.current = { app, navigate };
  });

  useEffect(() => {
    if (!journeyId) return;
    let stopped = false;
    let busy = false;

    const tick = async () => {
      const { app, navigate } = latest.current;
      const {
        session, activeJourney, isOnline, demoModifiers,
        setMonitor, simulatorRef, stationaryRef,
      } = app;
      if (stopped || activeJourney?.id !== journeyId) return;
      const route = parseRoutePolyline(activeJourney.route_polyline) || [];
      const destination = {
        latitude: activeJourney.dest_latitude ?? DEMO_DEST.latitude,
        longitude: activeJourney.dest_longitude ?? DEMO_DEST.longitude,
      };
      const sim = simulatorRef.current;
      const useSim = Boolean(sim && (capabilities.demo || activeJourney.demo));

      let fix = null;
      if (useSim) {
        sim.setModifiers(demoModifiers);
        fix = sim.next();
      } else {
        const { getCurrentFix } = await import('../services/locationService');
        fix = await getCurrentFix();
      }

      if (stopped) return;
      const { monitor } = latest.current.app;
      const nowMs = Date.now();
      const lastAt = monitor.lastFixAt ? new Date(monitor.lastFixAt).getTime() : nowMs;

      if (!fix) {
        // No fresh fix: GPS/connectivity interruption signal only.
        const gapMin = monitor.lastFixAt ? (nowMs - lastAt) / 60000 : 0;
        setMonitor((m) => ({ ...m, gpsGapMin: gapMin }));
        return;
      }

      // Stationary tracking: reset anchor on meaningful movement.
      const anchor = stationaryRef.current.anchor;
      if (!anchor || haversineM(anchor, fix) > 60) {
        stationaryRef.current = { anchor: fix, since: nowMs };
      }
      const stationaryMin = ((nowMs - stationaryRef.current.since) / 60000) +
        (fix.stationaryMinutes || 0);

      const deviationM = route.length ? distanceToPolylineM(fix, route) : null;
      const nearDestinationM = haversineM(fix, destination);
      const startedMs = new Date(activeJourney.started_at).getTime();
      const elapsedSec = Math.max(0, (nowMs - startedMs) / 1000);

      // Persist the fix (or queue it while offline).
      const payload = {
        latitude: fix.latitude,
        longitude: fix.longitude,
        accuracy: fix.accuracy ?? null,
        recordedAt: fix.recordedAt || new Date().toISOString(),
        stationaryMin,
        nearDestinationM,
        gpsGapMin: 0,
      };
      if (isOnline) {
        await dataService.recordLocationUpdate(session, activeJourney.id, payload);
      } else {
        await enqueueOp({ kind: 'location_update', journeyId: activeJourney.id, payload });
      }

      if (stopped) return;
      const assessment = await dataService.assessRisk(session, {
        deviationM,
        nearDestinationM,
        stationaryMin,
        elapsedSec,
        expectedDurationSec: activeJourney.expected_duration_seconds ?? null,
        gpsGapMin: monitor.gpsGapMin || 0,
        missedCheckins: monitor.missedCheckins,
        manualEmergency: false,
      });

      if (stopped) return;
      const { activeIncident, monitor: current } = latest.current.app;
      setMonitor((m) => ({
        ...m,
        lastFix: fix,
        lastFixAt: new Date().toISOString(),
        deviationM,
        nearDestinationM,
        stationaryMin,
        gpsGapMin: 0,
        risk: assessment,
        elapsedSec,
        distanceRemainingM: nearDestinationM,
      }));

      // --- Verification prompt lifecycle ---
      const promptNeeded = assessment.level === 'medium' || assessment.level === 'high';
      if (promptNeeded && !current.promptPending && !activeIncident) {
        await latest.current.app.issueVerificationPrompt(assessment);
        if (stopped) return;
        setMonitor((m) => ({ ...m, promptPending: true, promptIssuedAt: Date.now(), reminderSent: false }));
        if (!stopped && navigate) navigate('SafetyVerification');
      } else if (current.promptPending) {
        const ageSec = (Date.now() - (current.promptIssuedAt || Date.now())) / 1000;
        if (!current.reminderSent && ageSec >= REMINDER_AFTER_SEC) {
          await latest.current.app.issueVerificationPrompt(assessment);
          if (stopped) return;
          setMonitor((m) => ({ ...m, reminderSent: true }));
        }
        if (ageSec >= ESCALATE_AFTER_SEC && !activeIncident) {
          await latest.current.app.markVerificationMissed();
          if (stopped || latest.current.app.activeIncident) return;
          await latest.current.app.triggerSos('escalated_no_response');
          if (!stopped && navigate) navigate('EmergencyMode');
          return;
        }
      }

      // --- Critical risk: configured emergency escalation ---
      if (assessment.level === 'critical' && !activeIncident) {
        await latest.current.app.triggerSos('escalated_no_response');
        if (!stopped && navigate) navigate('EmergencyMode');
      }
    };

    const poll = async () => {
      if (busy || stopped) return;
      busy = true;
      try {
        await tick();
      } catch (error) {
        if (!stopped) console.warn('Journey monitoring update failed', error.message);
      } finally {
        busy = false;
      }
    };
    const interval = setInterval(poll, TICK_MS);
    poll();

    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [journeyId]);

  return app;
}
