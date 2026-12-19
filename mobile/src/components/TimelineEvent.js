import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';
import { formatTimestamp } from '../utils/format';

const ICONS = {
  journey_started: 'play-circle',
  journey_completed: 'checkmark-circle',
  route_deviation: 'git-branch',
  unexpected_stop: 'pause-circle',
  duration_overdue: 'timer',
  gps_interruption: 'cloud-offline',
  missed_checkin: 'alert',
  safety_verification_prompted: 'help-circle',
  safety_verification_confirmed: 'shield-checkmark',
  safety_verification_missed: 'warning',
  risk_level_changed: 'pulse',
  silent_sos: 'flash',
  fake_pin_sos: 'key',
  manual_sos: 'flash',
  emergency_escalated: 'megaphone',
};

const TONES = {
  route_deviation: colors.warn,
  unexpected_stop: colors.warn,
  duration_overdue: colors.warn,
  gps_interruption: colors.warn,
  safety_verification_prompted: colors.warn,
  safety_verification_missed: '#FF8A3D',
  silent_sos: colors.danger,
  fake_pin_sos: colors.danger,
  manual_sos: colors.danger,
  emergency_escalated: colors.danger,
};

export default function TimelineEvent({ event }) {
  const tone = TONES[event.event_type] || colors.accent;
  const icon = ICONS[event.event_type] || 'ellipse';
  return (
    <View style={styles.row}>
      <View style={[styles.icon, { borderColor: `${tone}55` }]}>
        <Ionicons name={icon} size={15} color={tone} />
      </View>
      <View style={styles.body}>
        <Text style={styles.type}>{event.event_type.replace(/_/g, ' ').toUpperCase()}</Text>
        <Text style={styles.desc}>{event.description}</Text>
        <Text style={styles.time}>{formatTimestamp(event.created_at)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  icon: {
    width: 30, height: 30, borderRadius: 10, borderWidth: 1,
    backgroundColor: '#101613', alignItems: 'center', justifyContent: 'center',
  },
  body: { flex: 1 },
  type: { color: colors.text, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  desc: { color: colors.textSecondary, fontSize: 13, marginTop: 2, lineHeight: 18 },
  time: { color: '#5A645D', fontSize: 11, marginTop: 3 },
});
