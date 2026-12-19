import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, HerizonLogo, Screen, SectionHeader } from '../components';
import { colors, typography } from '../constants/theme';
import { appConfig } from '../constants/config';

export default function About() {
  return (
    <Screen>
      <View style={styles.top}>
        <HerizonLogo size={52} showTagline />
      </View>

      <Card title="Why HERIZON exists">
        <Text style={typography.body}>
          Women travelling in taxis, app cabs and autos deserve a safety layer
          that works without depending on the cab platform itself. HERIZON
          monitors the journey, understands context, verifies discreetly and
          escalates only when the signals say it is needed.
        </Text>
      </Card>

      <Card title="Built by">
        <Text style={styles.team}>{appConfig.team}</Text>
        <Text style={typography.body}>React Native · Expo · Supabase · Node.js · FastAPI</Text>
      </Card>

      <Card title="What we are honest about">
        {[
          'Risk scores are explainable heuristics, not proof that a crime is occurring.',
          'Notifications dispatch only through configured FCM/SMS channels; delivery status is never faked.',
          'Background tracking is bounded by OS permissions, battery rules and app lifetime.',
          'No audio is recorded and no hidden microphone or volume-button monitoring is claimed.',
          'Demo events are explicitly labelled SIMULATED everywhere they appear.',
        ].map((line) => (
          <Text key={line} style={styles.line}>• {line}</Text>
        ))}
      </Card>

      <Card title="Emergency number">
        <Text style={styles.number}>{appConfig.emergencyNumber}</Text>
        <Text style={typography.body}>
          India's national emergency number is reachable in one tap from the
          dashboard, active journey and emergency console.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 20, marginBottom: 24, alignItems: 'center' },
  team: { color: colors.accent, fontSize: 16, fontWeight: '800', marginBottom: 6 },
  line: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: 6 },
  number: { color: colors.text, fontSize: 34, fontWeight: '900', marginBottom: 6 },
});
