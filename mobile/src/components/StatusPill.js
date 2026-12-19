import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

const tones = {
  neutral: { bg: '#151C18', fg: colors.textSecondary, dot: colors.textSecondary },
  accent: { bg: '#0E2417', fg: colors.accent, dot: colors.accent },
  warn: { bg: '#2A1F0E', fg: colors.warn, dot: colors.warn },
  danger: { bg: '#2A1010', fg: colors.danger, dot: colors.danger },
};

export default function StatusPill({ label, tone = 'neutral', style }) {
  const t = tones[tone] || tones.neutral;
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: `${t.fg}33` }, style]}>
      <View style={[styles.dot, { backgroundColor: t.dot }]} />
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
});
