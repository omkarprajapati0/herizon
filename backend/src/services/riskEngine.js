import { thresholds } from '../config/thresholds.js';

// Deterministic, explainable multi-signal risk scoring (0-100).
// Mirrors ai-engine/app/core.py so backend and Python service agree.
// This is a heuristic early-warning signal, NOT a claim that a crime is or is
// not occurring. Every contribution is returned so screens and guardians can
// see exactly why a level was reached.

function riskLevelFor(score) {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
}

/**
 * inputs: {
 *   deviationM: number|null        metres from the planned route
 *   nearDestinationM: number|null metres from destination (context damping)
 *   stationaryMin: number          continuous low-speed duration
 *   elapsedSec: number
 *   expectedDurationSec: number|null
 *   gpsGapMin: number|null         minutes since the last accepted GPS fix
 *   missedCheckins: number         unanswered safety verifications
 *   manualEmergency: boolean       silent SOS / fake PIN / manual SOS
 * }
 */
export function assessRisk(inputs) {
  const w = thresholds.weights;
  const signals = [];
  let score = 0;
  const nearDestination = Boolean(
    inputs.nearDestinationM !== null &&
    inputs.nearDestinationM !== undefined &&
    inputs.nearDestinationM <= thresholds.duration.nearDestinationM,
  );

  // --- Route deviation -------------------------------------------------
  const deviationM = inputs.deviationM ?? null;
  if (deviationM !== null && deviationM >= thresholds.deviation.significantM) {
    let contribution;
    if (deviationM >= thresholds.deviation.criticalM) contribution = w.deviationCritical;
    else contribution = w.deviationSignificant;
    // Context: converging on the destination is normal taxi behaviour.
    if (nearDestination) contribution = Math.round(contribution / 2);
    score += contribution;
    signals.push({
      signal: 'route_deviation',
      detail: `${Math.round(deviationM)} m off the planned route`,
      contribution,
    });
  }

  // --- Unexpected stop --------------------------------------------------
  const stopMin = inputs.stationaryMin ?? 0;
  if (stopMin >= thresholds.stop.prolongedMin) {
    score += w.prolongedStop;
    signals.push({ signal: 'unexpected_stop', detail: `stationary for ${Math.round(stopMin)} min`, contribution: w.prolongedStop });
  } else if (stopMin >= thresholds.stop.unexpectedAfterMin && !nearDestination) {
    score += w.unexpectedStop;
    signals.push({ signal: 'unexpected_stop', detail: `stationary for ${Math.round(stopMin)} min`, contribution: w.unexpectedStop });
  }

  // --- Journey duration ---------------------------------------------------
  if (inputs.expectedDurationSec && inputs.elapsedSec) {
    const ratio = inputs.elapsedSec / inputs.expectedDurationSec;
    if (ratio >= thresholds.duration.severelyOverdueFactor) {
      score += w.durationSeverely;
      signals.push({ signal: 'duration_overdue', detail: `${ratio.toFixed(1)}x expected duration`, contribution: w.durationSeverely });
    } else if (ratio >= thresholds.duration.overdueFactor) {
      score += w.durationOverdue;
      signals.push({ signal: 'duration_overdue', detail: `${ratio.toFixed(1)}x expected duration`, contribution: w.durationOverdue });
    }
  }

  // --- GPS feed interruption ---------------------------------------------
  const gap = inputs.gpsGapMin ?? null;
  if (gap !== null && gap >= thresholds.gps.gapCriticalMin) {
    score += w.gpsGapCritical;
    signals.push({ signal: 'gps_interruption', detail: `no accepted fix for ${Math.round(gap)} min`, contribution: w.gpsGapCritical });
  } else if (gap !== null && gap >= thresholds.gps.gapWarnMin) {
    score += w.gpsGap;
    signals.push({ signal: 'gps_interruption', detail: `no accepted fix for ${Math.round(gap)} min`, contribution: w.gpsGap });
  }

  // --- Missed safety check-ins ---------------------------------------------
  const missed = inputs.missedCheckins ?? 0;
  if (missed > 0) {
    const contribution = Math.min(w.missedCheckinCap, missed * w.missedCheckinEach);
    score += contribution;
    signals.push({ signal: 'missed_checkin', detail: `${missed} unanswered safety verification(s)`, contribution });
  }

  // --- Manual activation -----------------------------------------------------
  if (inputs.manualEmergency) {
    score = w.manualEmergency;
    signals.length = 0;
    signals.push({ signal: 'manual_emergency', detail: 'passenger activated emergency', contribution: w.manualEmergency });
    return { score: 100, level: 'critical', signals };
  }

  // --- Multi-signal escalation -------------------------------------------------
  if (signals.length >= 3) {
    score += w.multiSignalBonus;
    signals.push({ signal: 'multi_signal', detail: `${signals.length} concurrent risk signals`, contribution: w.multiSignalBonus });
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, level: riskLevelFor(score), signals };
}

// Maps a risk level to the monitoring action the app should take.
export function actionForLevel(level) {
  switch (level) {
    case 'critical':
      return { action: 'escalate_emergency', escalate: true, promptVerification: true };
    case 'high':
      return { action: 'escalate_verification', escalate: false, promptVerification: true };
    case 'medium':
      return { action: 'prompt_verification', escalate: false, promptVerification: true };
    default:
      return { action: 'continue_monitoring', escalate: false, promptVerification: false };
  }
}
