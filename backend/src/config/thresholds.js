// Configurable monitoring thresholds. All values can be tuned per deployment
// or per journey without changing engine logic.

export const thresholds = {
  // Route deviation (metres from planned route polyline).
  deviation: {
    ignoreBelowM: 150,      // GPS noise / lane changes: never a signal.
    minorM: 300,            // Traffic reroute: recorded, no verification prompt.
    significantM: 550,      // Counts as a deviation signal.
    criticalM: 1200,        // Strong signal even in isolation.
  },
  // Unexpected stop detection.
  stop: {
    unexpectedAfterMin: 5,  // Stationary beyond this triggers a signal.
    prolongedMin: 15,       // Far beyond any plausible traffic stop.
    speedMps: 1.5,          // Below this speed counts as stationary.
  },
  // Journey duration relative to the expected duration.
  duration: {
    overdueFactor: 1.4,
    severelyOverdueFactor: 2.0,
    nearDestinationM: 300,  // Damping zone around the destination.
  },
  // GPS feed health.
  gps: {
    gapWarnMin: 2,
    gapCriticalMin: 5,
  },
  // Safety verification.
  verification: {
    reminderAfterSec: 30,
    escalationAfterSec: 90,
  },
  // Risk signal weights (0-100 scale contributions, capped in the engine).
  weights: {
    deviationMinor: 8,
    deviationSignificant: 32,
    deviationCritical: 34,
    unexpectedStop: 16,
    prolongedStop: 26,
    durationOverdue: 12,
    durationSeverely: 22,
    gpsGap: 12,
    gpsGapCritical: 20,
    missedCheckinEach: 12,
    missedCheckinCap: 24,
    manualEmergency: 100,
    multiSignalBonus: 10,
  },
};
