import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, Screen, SectionHeader } from '../components';
import { colors } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

const TIPS = [
  { icon: 'share-social', title: 'Share the ride twice', body: 'Send the cab and driver details to a friend in chat before moving, alongside HERIZON guardian alerts.' },
  { icon: 'location', title: 'Sit where you can be seen', body: 'Prefer the rear seat behind the driver and keep the window lock within reach.' },
  { icon: 'call', title: 'Fake call script', body: 'Mention your live location out loud on a real or simulated call; it is a strong deterrent.' },
  { icon: 'key', title: 'Use the emergency PIN', body: 'If someone forces you to unlock HERIZON, entering the emergency PIN silently alerts guardians.' },
  { icon: 'eye', title: 'Track the route', body: 'Watch the planned polyline; ask calmly when the route changes and confirm prompts quickly.' },
  { icon: 'flash', title: 'Silent SOS when speaking is risky', body: 'The discreet SOS control alerts guardians without showing anything alarming on screen.' },
  { icon: 'battery-full', title: 'Battery and network', body: 'Start journeys above 20% battery; HERIZON keeps working with queued events when signal drops.' },
];

export default function SafetyTips() {
  return (
    <Screen>
      <SectionHeader title="Travel safety playbook" />
      {TIPS.map((t) => (
        <Card key={t.title}>
          <View style={styles.row}>
            <View style={styles.iconWrap}>
              <Ionicons name={t.icon} size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.body}>{t.body}</Text>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14 },
  iconWrap: {
    width: 40, height: 40, borderRadius: 14, backgroundColor: '#0F1A12',
    borderColor: '#1E3A28', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  title: { color: colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 },
});
