import test from 'node:test';
import assert from 'node:assert/strict';
import { assessRisk, actionForLevel } from '../src/services/riskEngine.js';
import { thresholds } from '../src/config/thresholds.js';

// Scenario A: minor traffic reroute — must stay low risk, no verification.
test('minor traffic deviation stays low risk', () => {
  const r = assessRisk({
    deviationM: thresholds.deviation.minorM, // 300 m
    nearDestinationM: 4000,
    stationaryMin: 1,
    elapsedSec: 600,
    expectedDurationSec: 1500,
    gpsGapMin: 0,
    missedCheckins: 0,
    manualEmergency: false,
  });
  assert.equal(r.level, 'low');
  assert.ok(r.score < 30);
  assert.equal(r.signals.length, 0);
});

// Scenario B: significant deviation alone prompts verification, not emergency.
test('significant deviation reaches medium risk with explanation', () => {
  const r = assessRisk({
    deviationM: 700,
    nearDestinationM: 4000,
    stationaryMin: 1,
    elapsedSec: 600,
    expectedDurationSec: 1500,
    gpsGapMin: 0,
    missedCheckins: 0,
    manualEmergency: false,
  });
  assert.equal(r.level, 'medium');
  assert.ok(r.signals.some((s) => s.signal === 'route_deviation'));
  assert.equal(actionForLevel(r.level).promptVerification, true);
  assert.equal(actionForLevel(r.level).escalate, false);
});

// Scenario C: deviation + prolonged stop + missed check-in escalates.
test('stacked signals escalate to critical', () => {
  const r = assessRisk({
    deviationM: 900,
    nearDestinationM: 8000,
    stationaryMin: thresholds.stop.prolongedMin,
    elapsedSec: 3600,
    expectedDurationSec: 1500,
    gpsGapMin: thresholds.gps.gapCriticalMin,
    missedCheckins: 2,
    manualEmergency: false,
  });
  assert.ok(['high', 'critical'].includes(r.level));
  assert.ok(r.score >= 60);
  const names = r.signals.map((s) => s.signal);
  assert.ok(names.includes('route_deviation'));
  assert.ok(names.includes('unexpected_stop'));
  assert.ok(names.includes('gps_interruption'));
  assert.ok(names.includes('missed_checkin'));
});

test('manual emergency forces critical', () => {
  const r = assessRisk({
    deviationM: 0, nearDestinationM: null, stationaryMin: 0,
    elapsedSec: 60, expectedDurationSec: 900, gpsGapMin: 0,
    missedCheckins: 0, manualEmergency: true,
  });
  assert.equal(r.score, 100);
  assert.equal(r.level, 'critical');
  assert.equal(actionForLevel('critical').action, 'escalate_emergency');
});

test('approaching destination damps deviation contribution', () => {
  const far = assessRisk({
    deviationM: 700, nearDestinationM: 5000, stationaryMin: 0,
    elapsedSec: 600, expectedDurationSec: 1500, gpsGapMin: 0,
    missedCheckins: 0, manualEmergency: false,
  });
  const near = assessRisk({
    deviationM: 700, nearDestinationM: thresholds.duration.nearDestinationM,
    stationaryMin: 0, elapsedSec: 600, expectedDurationSec: 1500,
    gpsGapMin: 0, missedCheckins: 0, manualEmergency: false,
  });
  assert.ok(near.score < far.score);
});

test('scores are bounded to 0..100', () => {
  const r = assessRisk({
    deviationM: 5000, nearDestinationM: 90000, stationaryMin: 60,
    elapsedSec: 7200, expectedDurationSec: 600, gpsGapMin: 30,
    missedCheckins: 9, manualEmergency: false,
  });
  assert.ok(r.score <= 100 && r.score >= 0);
});
