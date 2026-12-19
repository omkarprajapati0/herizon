import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';
import { formatTimestamp, metresLabel } from '../utils/format';

export default function JourneyCard({ journey, onPress }) {
  const statusTone = journey.status === 'emergency'
    ? colors.danger
    : journey.status === 'completed'
      ? colors.accent
      : colors.warn;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.card}
      disabled={!onPress}
      activeOpacity={0.85}
    >
      <View style={styles.top}>
        <View style={styles.route}>
          <Ionicons name="location" size={15} color={colors.accent} />
          <Text style={styles.place} numberOfLines={1}>{journey.start_location || 'Start'}</Text>
          <Ionicons name="arrow-forward" size={12} color="#5A645D" />
          <Text style={[styles.place, { flexShrink: 1 }]} numberOfLines={1}>{journey.destination}</Text>
        </View>
        <Text style={[styles.status, { color: statusTone }]}>{journey.status?.toUpperCase()}</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{journey.transport_type?.toUpperCase()}</Text>
        <Text style={styles.meta}>{formatTimestamp(journey.started_at)}</Text>
        {journey.driver_name ? <Text style={styles.meta}>Driver: {journey.driver_name}</Text> : null}
        {journey.vehicle_number ? <Text style={styles.meta}>· {journey.vehicle_number}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: 18, padding: 16, marginBottom: 12,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  place: { color: colors.text, fontSize: 14, fontWeight: '600' },
  status: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  meta: { color: colors.textSecondary, fontSize: 11 },
});
