import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withRepeat, withTiming, withSequence,
} from 'react-native-reanimated';
import { colors } from '../constants/theme';

// Large SOS control with a continuous pulse (Reanimated micro-interaction).
// variant 'silent' renders the discreet secondary control used for silent SOS.
export default function SOSButton({ onPress, label = 'SOS', variant = 'danger', hint }) {
  const pulse = useSharedValue(1);
  const press = useSharedValue(1);

  useEffect(() => {
    if (variant !== 'danger') return undefined;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 900 }),
        withTiming(1, { duration: 900 }),
      ),
      -1,
      true,
    );
    return () => {
      pulse.value = 1;
    };
  }, [variant, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * press.value }],
  }));

  return (
    <Animated.View style={[styles.wrap, pulseStyle]}>
      <Pressable
        onPressIn={() => { press.value = withTiming(0.94, { duration: 100 }); }}
        onPressOut={() => { press.value = withTiming(1, { duration: 140 }); }}
        onPress={onPress}
        style={variant === 'danger' ? styles.button : styles.silentButton}
      >
        <Text style={variant === 'danger' ? styles.label : styles.silentLabel}>
          {variant === 'danger' ? label : 'SILENT SOS'}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  button: {
    backgroundColor: colors.danger,
    borderRadius: 22,
    paddingVertical: 20,
    alignItems: 'center',
  },
  label: { color: '#1A0505', fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  hint: { color: '#3D0E0E', fontSize: 11, marginTop: 4, fontWeight: '600' },
  silentButton: {
    backgroundColor: '#101815',
    borderColor: '#243029',
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  silentLabel: { color: colors.accentSoft, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
});
