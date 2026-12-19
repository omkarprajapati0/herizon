// Mobile mirror of the deterministic risk engine. Used only when no backend
// is reachable (offline or unconfigured). Scores match backend/ai-engine rules.

const W = {
  deviationSignificant: 32,
  deviationCritical: 40,
  prolongedStop: 26,
  unexpectedStop: 16,
  durationOverdue: 12,
  durationSeverely: 22,
  gpsGap: 12,
  gpsGapCritical: 20,
  missedCheckinEach: 12,
  missedCheckinCap: 24,
  manualEmergency: 100,
  multiSignalBonus: 10,
};

const levelFor = (score) => (score >= 80 ? 'critical' : score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low');

export function assessRiskLocal(inputs) {
  if (inputs.manualEmergency) {
    return { score: 100, level: 'critical', engine: 'mobile-deterministic', signals: [{ signal: 'manual_emergency', contribution: 100, detail: 'passenger activated emergency' }] };
  }
  const signals = [];
  let score = 0;
  const nearDest = (inputs.nearDestinationM ?? Infinity) <= 300;

  const d = inputs.deviationM;
  if (d != null && d >= 550) {
    let c = d >= 1200 ? W.deviationCritical : W.deviationSignificant;
    if (nearDest) c = Math.round(c / 2);
    score += c;
    signals.push({ signal: 'route_deviation', detail: `${Math.round(d)} m off the planned route`, contribution: c });
  }

  const stop = inputs.stationaryMin ?? 0;
  if (stop >= 15) {
    score += W.prolongedStop;
    signals.push({ signal: 'unexpected_stop', detail: `stationary for ${Math.round(stop)} min`, contribution: W.prolongedStop });
  } else if (stop >= 5 && !nearDest) {
    score += W.unexpectedStop;
    signals.push({ signal: 'unexpected_stop', detail: `stationary for ${Math.round(stop)} min`, contribution: W.unexpectedStop });
  }

  if (inputs.expectedDurationSec && inputs.elapsedSec) {
    const ratio = inputs.elapsedSec / inputs.expectedDurationSec;
    const c = ratio >= 2 ? W.durationSeverely : ratio >= 1.4 ? W.durationOverdue : 0;
    if (c) {
      score += c;
      signals.push({ signal: 'duration_overdue', detail: `${ratio.toFixed(1)}x expected duration`, contribution: c });
    }
  }

  const gap = inputs.gpsGapMin ?? 0;
  if (gap >= 5) {
    score += W.gpsGapCritical;
    signals.push({ signal: 'gps_interruption', detail: `no accepted fix for ${Math.round(gap)} min`, contribution: W.gpsGapCritical });
  } else if (gap >= 2) {
    score += W.gpsGap;
    signals.push({ signal: 'gps_interruption', detail: `no accepted fix for ${Math.round(gap)} min`, contribution: W.gpsGap });
  }

  const missed = inputs.missedCheckins ?? 0;
  if (missed > 0) {
    const c = Math.min(W.missedCheckinCap, missed * W.missedCheckinEach);
    score += c;
    signals.push({ signal: 'missed_checkin', detail: `${missed} unanswered safety verification(s)`, contribution: c });
  }

  if (signals.length >= 3) {
    score += W.multiSignalBonus;
    signals.push({ signal: 'multi_signal', detail: `${signals.length} concurrent risk signals`, contribution: W.multiSignalBonus });
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, level: levelFor(score), engine: 'mobile-deterministic', signals };
}
