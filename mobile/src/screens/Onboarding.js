import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton, HerizonLogo, Screen } from '../components';
import { colors, typography } from '../constants/theme';

const PAGES = [
  {
    icon: 'shield-checkmark',
    title: 'A guardian for every ride',
    body: 'HERIZON monitors your taxi, Uber, Ola and auto journeys end to end and quietly watches for the moments that matter.',
  },
  {
    icon: 'pulse',
    title: 'Contextual risk intelligence',
    body: 'Route deviation, unexpected stops, overdue journeys and missed check-ins are scored together, with reasons shown for every change.',
  },
  {
    icon: 'people',
    title: 'Your guardian network',
    body: 'Choose trusted contacts who receive journey alerts and, only when you need it, your live location with a one-tap emergency link.',
  },
];

export default function Onboarding({ onOnboarded }) {
  const [page, setPage] = useState(0);
  const info = PAGES[page];
  const last = page === PAGES.length - 1;

  const next = async () => {
    if (!last) {
      setPage(page + 1);
      return;
    }
    await onOnboarded();
  };

  return (
    <Screen>
      <View style={styles.top}>
        <HerizonLogo size={36} />
      </View>
      <View style={styles.body}>
        <Text style={styles.icon}>{info.icon === 'shield-checkmark' ? '◆' : info.icon === 'pulse' ? '▲' : '●'}</Text>
        <Text style={typography.title}>{info.title}</Text>
        <Text style={styles.bodyText}>{info.body}</Text>
      </View>
      <View style={styles.dots}>
        {PAGES.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.actions}>
        <AppButton title={last ? 'Get started' : 'Continue'} onPress={next} />
        <AppButton
          title="Skip"
          variant="ghost"
          onPress={onOnboarded}
          style={{ marginTop: 10 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 20, marginBottom: 40 },
  body: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  icon: { color: colors.accent, fontSize: 30, marginBottom: 18 },
  bodyText: { ...typography.body, textAlign: 'center', marginTop: 16, paddingHorizontal: 10 },
  dots: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 26 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#1B221D' },
  dotActive: { backgroundColor: colors.accent, width: 22 },
  actions: { marginBottom: 20 },
});
