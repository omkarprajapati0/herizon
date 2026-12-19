import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, Screen, SectionHeader, StatusPill } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { pendingOps } from '../services/offlineQueue';
import { formatTimestamp } from '../utils/format';

// DEMO SCENARIO CONTROLLER — judging surface for the five required scenarios.
// Every control here only toggles labelled simulation modifiers; real GPS and
// real provider dispatch are never touched by this panel.
const SCENARIOS = [
  {
    id: 'normal',
    title: '1 · Normal journey',
    body: 'Start a journey, let monitoring play along the planned corridor, then confirm safe arrival.',
    route: 'StartJourney',
  },
  {
    id: 'deviation',
    title: '2 · Route deviation',
    body: 'Enable the deviation modifier, start (or continue) a journey and watch the contextual risk readout climb to a verification prompt.',
    toggle: 'deviate',
  },
  {
    id: 'noresponse',
    title: '3 · Passenger does not respond',
    body: 'Enable stop + deviation modifiers, ignore the verification prompt, and watch reminder → 90s countdown → automatic emergency escalation with guardian notification.',
    toggles: ['deviate', 'stop'],
  },
  {
    id: 'silentsos',
    title: '4 · Manual silent SOS',
    body: 'Use the discreet silent SOS control (or the emergency fake PIN) and open the emergency incident details.',
    route: 'SafetyPin',
  },
  {
    id: 'offline',
    title: '5 · Internet interruption',
    body: 'Enable the offline modifier, observe last-known-position + queued events, then reconnect to drain the queue.',
    toggle: 'offline',
  },
];

export default function DemoPanel() {
  const navigation = useNavigation();
  const { demoModifiers, applyDemoModifiers, activeJourney } = useApp();
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    pendingOps().then(setQueue);
  }, [demoModifiers, activeJourney?.id]);

  return (
    <Screen>
      <SectionHeader title="Demo scenario controller" />
      <Card>
        <Text style={typography.body}>
          These controls only toggle SIMULATED modifiers on the labelled demo
          track: GPS playback, deviations, stops and connectivity loss. Real
          journeys with device GPS are unaffected.
        </Text>
        <View style={styles.pillRow}>
          <StatusPill label={`DEVIATION ${demoModifiers.deviate ? 'ON' : 'OFF'}`} tone={demoModifiers.deviate ? 'warn' : 'neutral'} />
          <StatusPill label={`STOP ${demoModifiers.stop ? 'ON' : 'OFF'}`} tone={demoModifiers.stop ? 'warn' : 'neutral'} />
          <StatusPill label={`OFFLINE SIM ${demoModifiers.offline ? 'ON' : 'OFF'}`} tone={demoModifiers.offline ? 'danger' : 'neutral'} />
        </View>
      </Card>

      {SCENARIOS.map((s) => (
        <Card key={s.id} title={s.title}>
          <Text style={styles.body}>{s.body}</Text>
          <View style={styles.actions}>
            {s.route && (
              <AppButton
                title={s.id === 'silentsos' ? 'Open safety PIN surface' : 'Start a demo journey'}
                variant="secondary"
                onPress={() => navigation.navigate(s.route)}
              />
            )}
            {s.toggle && (
              <AppButton
                title={demoModifiers[s.toggle] ? 'Disable modifier' : 'Enable modifier'}
                variant="secondary"
                onPress={() => applyDemoModifiers({ [s.toggle]: !demoModifiers[s.toggle] })}
              />
            )}
            {s.toggles && (
              <>
                <AppButton
                  title="Enable deviation + stop"
                  variant="secondary"
                  onPress={() => applyDemoModifiers({ deviate: true, stop: true })}
                />
                <AppButton
                  title="Reset modifiers"
                  variant="ghost"
                  onPress={() => applyDemoModifiers({ deviate: false, stop: false, offline: false })}
                  style={{ marginTop: 8 }}
                />
              </>
            )}
          </View>
        </Card>
      ))}

      <Card title="Queued (pending sync) operations">
        {queue.length ? (
          queue.map((op) => (
            <View key={op.id} style={styles.queueRow}>
              <Text style={styles.queueKind}>{op.kind}</Text>
              <Text style={styles.queueTime}>queued {formatTimestamp(op.queuedAt)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.none}>Queue empty.</Text>
        )}
        <View style={{ height: 10 }} />
        <AppButton
          title="Reconnect simulation & sync queue"
          onPress={() => applyDemoModifiers({ offline: false })}
          variant="secondary"
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  body: { ...typography.body, marginBottom: 12 },
  actions: { gap: 8 },
  queueRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  queueKind: { color: colors.text, fontSize: 12, fontWeight: '700' },
  queueTime: { color: colors.textSecondary, fontSize: 11 },
  none: { color: colors.textSecondary, fontSize: 12 },
});
