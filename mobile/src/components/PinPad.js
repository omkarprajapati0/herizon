import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

// Numeric PIN entry surface. Used both for normal unlocking and for the fake
// emergency PIN path; the emergency outcome is visually identical on purpose.
export default function PinPad({ length = 4, onComplete, title = 'Enter safety PIN' }) {
  const [digits, setDigits] = useState([]);

  const push = (d) => {
    if (digits.length >= length) return;
    const next = [...digits, d];
    setDigits(next);
    if (next.length === length) {
      const pin = next.join('');
      setDigits([]);
      onComplete?.(pin);
    }
  };

  const back = () => setDigits((d) => d.slice(0, -1));

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.dots}>
        {Array.from({ length }).map((_, i) => (
          <View key={i} style={[styles.dot, i < digits.length && styles.dotFilled]} />
        ))}
      </View>
      <View style={styles.grid}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
          <Pressable key={n} style={styles.key} onPress={() => push(n)}>
            <Text style={styles.keyText}>{n}</Text>
          </Pressable>
        ))}
        <View style={styles.keyGhost} />
        <Pressable style={styles.key} onPress={() => push('0')}>
          <Text style={styles.keyText}>0</Text>
        </Pressable>
        <Pressable style={styles.keyGhost} onPress={back}>
          <Ionicons name="backspace-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  title: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 14, marginVertical: 18 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#1B221D' },
  dotFilled: { backgroundColor: colors.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: 240, gap: 14, justifyContent: 'center' },
  key: {
    width: 66, height: 56, borderRadius: 16, backgroundColor: colors.card,
    borderColor: colors.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  keyText: { color: colors.text, fontSize: 20, fontWeight: '700' },
  keyGhost: { width: 66, height: 56, alignItems: 'center', justifyContent: 'center' },
});
