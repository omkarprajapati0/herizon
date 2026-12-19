import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

export default function HerizonLogo({ size = 40, showTagline = false, onPress }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.mark, { width: size, height: size, borderRadius: size * 0.32 }]}>
        <Ionicons name="shield-checkmark" size={size * 0.55} color={colors.accent} />
      </View>
      <View>
        <Text style={styles.wordmark}>HERIZON</Text>
        {showTagline && <Text style={styles.tagline}>Her Journey. Her Freedom. Her Safety.</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: {
    backgroundColor: '#0F1A12',
    borderWidth: 1,
    borderColor: '#1E3A28',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 3,
  },
  tagline: {
    color: colors.textSecondary,
    fontSize: 11,
    letterSpacing: 0.6,
    marginTop: 2,
  },
});
