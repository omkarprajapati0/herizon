import { repo } from '../services/repository.js';

// Safety verification timeline recording. The interactive prompt, reminders and
// escalation countdown run in the mobile app; every outcome is recorded here so
// the incident timeline stays authoritative.

export async function promptVerification(req, res) {
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  await repo.addRiskEvent(journey.id, {
    event_type: 'safety_verification_prompted',
    risk_score: null,
    risk_level: null,
    description: 'Discreet safety verification prompted',
    signals: req.body?.signals ?? null,
  });
  return res.json({ prompted: true });
}

export async function confirmVerification(req, res) {
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  await repo.addRiskEvent(journey.id, {
    event_type: 'safety_verification_confirmed',
    risk_score: 0,
    risk_level: 'low',
    description: 'Passenger confirmed "I am safe"',
    signals: null,
  });
  return res.json({ acknowledged: true, continueMonitoring: true });
}

export async function missVerification(req, res) {
  const journey = await repo.getJourney(req.params.id);
  if (!journey || journey.user_id !== req.userId) {
    return res.status(404).json({ error: 'journey not found' });
  }
  await repo.addRiskEvent(journey.id, {
    event_type: 'safety_verification_missed',
    risk_score: 70,
    risk_level: 'high',
    description: 'Safety verification countdown expired without a response',
    signals: [{ signal: 'missed_checkin', contribution: 70, detail: 'verification unanswered' }],
  });
  return res.json({ recorded: true, shouldEscalate: true });
}
