import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, RISK_LEVELS } from '../constants/theme';

// Explainable risk readout: score bar + per-signal contributions.
export default function RiskGauge({ risk }) {
  const level = RISK_LEVELS[risk?.level] || RISK_LEVELS.low;
  const score = Math.max(0, Math.min(100, risk?.score ?? 0));
  const signals = risk?.signals || [];

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.level, { color: level.color }]}>{level.label}</Text>
        <Text style={styles.score}>{score}/100</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${score}%`, backgroundColor: level.color }]} />
      </View>
      <Text style={styles.action}>{level.action} · engine: {risk?.engine || 'idle'}</Text>
      {signals.length > 0 && (
        <View style={styles.signals}>
          {signals.map((s, idx) => (
            <View key={`${s.signal}-${idx}`} style={styles.signalRow}>
              <Text style={styles.signalName}>{s.signal.replace(/_/g, ' ')}</Text>
              <Text style={styles.signalDetail}>{s.detail} (+{s.contribution})</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  level: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  score: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0F1512',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: 8,
  },
  fill: { height: '100%' },
  action: { color: colors.textSecondary, fontSize: 12, marginTop: 8 },
  signals: { marginTop: 12, gap: 6 },
  signalRow: {
    backgroundColor: '#101613',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  signalName: { color: colors.text, fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  signalDetail: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
});
