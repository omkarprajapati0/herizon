import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authService from '../services/authService';
import * as dataService from '../services/dataService';
import { recordNotification } from '../services/dataService';
import * as locationService from '../services/locationService';
import { notifyGuardians, ensureNotificationPermission, presentLocalPrompt } from '../services/notificationService';
import { enqueueOp, flushQueue, pendingOps, watchConnectivity } from '../services/offlineQueue';
import { capabilities } from '../constants/config';
import { DEMO_ROUTE_POINTS } from '../constants/demoRoutes';
import { haversineM } from '../utils/geo';
import { SAFETY_STATUS } from '../constants/theme';

const AppContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

const emptyMonitor = {
  lastFix: null,
  lastFixAt: null,
  deviationM: null,
  nearDestinationM: null,
  stationaryMin: 0,
  gpsGapMin: 0,
  risk: { score: 0, level: 'low', signals: [], engine: 'idle' },
  promptPending: false,
  promptIssuedAt: null,
  reminderSent: false,
  missedCheckins: 0,
  elapsedSec: 0,
  distanceRemainingM: null,
};

export function AppProvider({ children }) {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [journeys, setJourneys] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [pinsReady, setPinsReady] = useState(false);
  const [backgroundStatus, setBackgroundStatus] = useState({ requested: false, granted: false, reason: null });
  const [isOnline, setIsOnline] = useState(true);
  const [monitor, setMonitor] = useState(emptyMonitor);
  const [activeIncident, setActiveIncident] = useState(null);
  const [demoModifiers, setDemoModifiers] = useState({ deviate: false, stop: false, offline: false });
  const simulatorRef = useRef(null);
  const stationaryRef = useRef({ anchor: null, since: null });
  const watchRef = useRef(null);

  const activeJourney = useMemo(
    () => journeys.find((j) => j.status === 'active' || j.status === 'emergency') || null,
    [journeys],
  );

  const safetyStatus = useMemo(() => {
    if (activeIncident?.status === 'active') return SAFETY_STATUS.EMERGENCY;
    if (monitor.promptPending) return SAFETY_STATUS.VERIFY;
    if (activeJourney) return SAFETY_STATUS.MONITORING;
    return SAFETY_STATUS.IDLE;
  }, [activeIncident, activeJourney, monitor.promptPending]);

  // ---------------- bootstrap ----------------
  useEffect(() => {
    let onlineUnsub;
    (async () => {
      const sess = await authService.currentSession();
      setSession(sess);
      if (sess) {
        const [c, j, i, n, pins] = await Promise.all([
          dataService.listContacts(sess),
          dataService.listJourneys(sess),
          dataService.listIncidents(sess),
          dataService.listNotifications(sess),
          authService.hasPins(),
        ]);
        setContacts(c);
        setJourneys(j);
        setIncidents(i);
        setNotifications(n);
        setPinsReady(pins);
        setActiveIncident(i.find((x) => x.status === 'active') || null);
        await ensureNotificationPermission();
      }
      onlineUnsub = watchConnectivity(setIsOnline);
      setBooting(false);
    })();
    return () => onlineUnsub && onlineUnsub();
  }, []);

  // ---------------- auth ----------------
  const applySession = async (sess) => {
    setSession(sess);
    if (!sess) {
      setContacts([]);
      setJourneys([]);
      setIncidents([]);
      setNotifications([]);
      setActiveIncident(null);
      setMonitor(emptyMonitor);
      return;
    }
    setContacts(await dataService.listContacts(sess));
    setJourneys(await dataService.listJourneys(sess));
    setIncidents(await dataService.listIncidents(sess));
    setNotifications(await dataService.listNotifications(sess));
    setActiveIncident((await dataService.listIncidents(sess)).find((x) => x.status === 'active') || null);
  };

  const signIn = async (email, password) => {
    const res = await authService.signIn({ email, password });
    await applySession(await authService.currentSession());
    return res;
  };

  const signUp = async (payload) => {
    const res = await authService.signUp(payload);
    if (!res.needsEmailVerification) await applySession(await authService.currentSession());
    return res;
  };

  const signOutUser = async () => {
    await authService.signOut();
    await applySession(null);
  };

  // ---------------- contacts ----------------
  const addContact = async (payload) => {
    const row = await dataService.createContact(session, payload);
    setContacts(await dataService.listContacts(session));
    return row;
  };
  const editContact = async (id, patch) => {
    await dataService.updateContact(session, id, patch);
    setContacts(await dataService.listContacts(session));
  };
  const removeContact = async (id) => {
    await dataService.deleteContact(session, id);
    setContacts(await dataService.listContacts(session));
  };
  const testContact = async (contact) => dataService.sendTestNotification(session, contact);

  // ---------------- journeys ----------------
  const startJourney = async (payload) => {
    const routePoints = capabilities.demo && !payload.routePoints
      ? DEMO_ROUTE_POINTS
      : payload.routePoints;
    const started = await dataService.startJourney(session, {
      ...payload,
      routePoints,
    });
    const journey = started.journey || started;
    setJourneys(await dataService.listJourneys(session));

    simulatorRef.current = new locationService.DemoTrackSimulator(
      routePoints || DEMO_ROUTE_POINTS,
    );
    stationaryRef.current = { anchor: null, since: null };
    setMonitor({ ...emptyMonitor });

    const chosen = (payload.contactIds || []).map((id) => contacts.find((c) => c.id === id)).filter(Boolean);
    if (chosen.length) {
      for (const contact of chosen) {
        await recordNotification(session, {
          journey_id: journey.id,
          recipient: contact.phone || contact.contact_name,
          notification_type: 'journey_started',
          channel: 'inapp',
          delivery_status: started.backend === false && capabilities.demo ? 'simulated' : 'sent',
          provider_response: capabilities.demo
            ? 'DEMO MODE: guardian journey-start notice simulated'
            : 'Recorded journey start audit entry; provider dispatch handled by backend when configured',
        });
      }
      setNotifications(await dataService.listNotifications(session));
    }
    await requestBackgroundMonitoring();
    return journey;
  };

  const requestBackgroundMonitoring = async () => {
    const fg = await locationService.requestForegroundPermission();
    if (!fg.granted) {
      setBackgroundStatus({ requested: true, granted: false, reason: 'Foreground location permission denied; live map tracking is unavailable.' });
      return backgroundStatus;
    }
    const bg = await locationService.requestBackgroundPermission();
    let started = false;
    if (bg.granted) {
      locationService.defineBackgroundTask(async (fix) => {
        await dataService.recordLocationUpdate(session, activeJourneyIdRef.current, fix);
      });
      started = await locationService.startBackgroundUpdates();
    }
    setBackgroundStatus({
      requested: true,
      granted: Boolean(bg.granted && started),
      reason: bg.reason || (bg.granted && !started
        ? 'Background task could not start on this device/build.'
        : null),
    });
    return { foreground: fg, background: bg, taskStarted: started };
  };

  const activeJourneyIdRef = useRef(null);
  useEffect(() => {
    activeJourneyIdRef.current = activeJourney?.id || null;
  }, [activeJourney]);

  // Reconnect: drain the offline queue in order.
  useEffect(() => {
    if (!isOnline || !session) return undefined;
    flushQueue(async (op) => {
      if (op.kind === 'location_update' && op.journeyId) {
        await dataService.recordLocationUpdate(session, op.journeyId, op.payload);
        return true;
      }
      return op.kind === 'demo-offline-note';
    }).catch(() => {});
    return undefined;
  }, [isOnline, session]);

  const confirmArrival = async () => {
    if (!activeJourney) return null;
    await dataService.completeJourney(session, activeJourney.id);
    setJourneys(await dataService.listJourneys(session));
    setMonitor(emptyMonitor);
    simulatorRef.current = null;
    await locationService.stopBackgroundUpdates();
    return true;
  };

  // ---------------- verification / escalation ----------------
  const issueVerificationPrompt = async (risk) => {
    await dataService.recordRiskEvent(session, activeJourneyIdRef.current, {
      event_type: 'safety_verification_prompted',
      risk_level: risk.level,
      risk_score: risk.score,
      description: 'Unusual journey change detected; discreet verification requested',
      signals: risk.signals,
    });
    await presentLocalPrompt({
      title: 'Everything okay?',
      body: 'We noticed an unusual change in your journey. Tap to confirm you are safe.',
    });
  };

  const respondVerification = async (choice) => {
    const journeyId = activeJourneyIdRef.current;
    if (choice === 'safe') {
      await dataService.recordRiskEvent(session, journeyId, {
        event_type: 'safety_verification_confirmed',
        risk_level: 'low',
        risk_score: 0,
        description: 'Passenger confirmed "I am safe"',
        signals: null,
      });
      setMonitor((m) => ({
        ...m,
        promptPending: false,
        promptIssuedAt: null,
        reminderSent: false,
        missedCheckins: 0,
      }));
      return { acknowledged: true };
    }
    // 'help' -> immediate emergency activation
    return triggerSos('manual_sos');
  };

  const markVerificationMissed = async () => {
    await dataService.recordRiskEvent(session, activeJourneyIdRef.current, {
      event_type: 'safety_verification_missed',
      risk_level: 'high',
      risk_score: 70,
      description: 'Safety verification countdown expired without a response',
      signals: [{ signal: 'missed_checkin', contribution: 70, detail: 'verification unanswered' }],
    });
    setMonitor((m) => ({ ...m, missedCheckins: m.missedCheckins + 1 }));
  };

  // ---------------- emergency ----------------
  const triggerSos = async (incidentType) => {
    if (activeIncident?.status === 'active') return activeIncident;
    const loc = monitor.lastFix;
    const res = await dataService.createIncident(session, {
      incidentType,
      journeyId: activeJourneyIdRef.current,
      latitude: loc?.latitude ?? null,
      longitude: loc?.longitude ?? null,
    });
    if (!res.backend) {
      await notifyGuardians(session, {
        incident: res.incident,
        contacts,
        journey: activeJourney,
      });
      setNotifications(await dataService.listNotifications(session));
    }
    if (activeJourney) {
      setJourneys((prev) => prev.map((j) => (j.id === activeJourney.id ? { ...j, status: 'emergency' } : j)));
      await dataService.recordRiskEvent(session, activeJourneyIdRef.current, {
        event_type: incidentType,
        risk_level: 'critical',
        risk_score: 100,
        description: `Emergency activated via ${incidentType.replace(/_/g, ' ')}`,
        signals: [{ signal: 'manual_emergency', contribution: 100, detail: incidentType }],
      });
    }
    setActiveIncident(res.incident);
    setIncidents(await dataService.listIncidents(session));
    await presentLocalPrompt({
      title: 'Emergency contacts notified',
      body: 'HERIZON is sharing your last known location with your guardians.',
    });
    return res.incident;
  };

  const resolveEmergency = async () => {
    if (!activeIncident) return null;
    await dataService.resolveIncident(session, activeIncident.id);
    const list = await dataService.listIncidents(session);
    setIncidents(list);
    setActiveIncident(null);
    setMonitor((m) => ({ ...m, promptPending: false, promptIssuedAt: null, reminderSent: false }));
    return true;
  };

  // ---------------- pins ----------------
  const configurePins = async (normalPin, emergencyPin) => {
    await authService.savePins({ normalPin, emergencyPin });
    setPinsReady(true);
    return true;
  };

  const submitPin = async (pin) => {
    const match = await authService.matchPin(pin);
    if (match === 'emergency') {
      // Silent activation: identical UI outcome to a normal unlock.
      await triggerSos('fake_pin_sos');
      return 'normal';
    }
    return match;
  };

  // ---------------- histories ----------------
  const refreshHistories = async () => {
    if (!session) return;
    setJourneys(await dataService.listJourneys(session));
    setIncidents(await dataService.listIncidents(session));
    setNotifications(await dataService.listNotifications(session));
  };

  const applyDemoModifiers = async (patch) => {
    setDemoModifiers((prev) => {
      const next = { ...prev, ...patch };
      simulatorRef.current?.setModifiers(next);
      return next;
    });
    if (patch.offline) {
      await enqueueOp({
        kind: 'demo-offline-note',
        label: 'DEMO: connectivity loss simulated',
      });
    }
  };

  const value = {
    booting,
    session,
    contacts,
    journeys,
    incidents,
    notifications,
    pinsReady,
    backgroundStatus,
    isOnline,
    monitor,
    activeJourney,
    activeIncident,
    safetyStatus,
    demoModifiers,
    simulatorRef,
    stationaryRef,
    setMonitor,
    signIn,
    signUp,
    signOutUser,
    addContact,
    editContact,
    removeContact,
    testContact,
    startJourney,
    confirmArrival,
    requestBackgroundMonitoring,
    respondVerification,
    markVerificationMissed,
    issueVerificationPrompt,
    triggerSos,
    resolveEmergency,
    configurePins,
    submitPin,
    refreshHistories,
    applyDemoModifiers,
    pendingOps,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export { haversineM };
