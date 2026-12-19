import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../constants/theme';

// Primary action button. variants: primary | secondary | danger | ghost.
export default function AppButton({
  title, onPress, variant = 'primary', disabled = false, loading = false, style, subtitle,
}) {
  const pressedStyle = variant === 'primary'
    ? styles.primaryPressed
    : variant === 'danger'
      ? styles.dangerPressed
      : styles.secondaryPressed;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        variant === 'ghost' && styles.ghost,
        pressed && pressedStyle,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#06120B' : colors.accent} />
      ) : (
        <>
          <Text
            style={[
              styles.title,
              variant === 'primary' && styles.titleDark,
              variant === 'danger' && styles.titleDark,
              variant === 'secondary' && styles.titleAccent,
              variant === 'ghost' && styles.titleGhost,
            ]}
          >
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primary: { backgroundColor: colors.accent },
  primaryPressed: { backgroundColor: colors.accentSoft },
  secondary: { backgroundColor: '#101815', borderColor: '#1F2A24' },
  secondaryPressed: { backgroundColor: '#16211B' },
  danger: { backgroundColor: colors.danger },
  dangerPressed: { backgroundColor: '#FF6B6B' },
  ghost: { backgroundColor: 'transparent', borderColor: '#232B26' },
  disabled: { opacity: 0.45 },
  title: { fontSize: 15, fontWeight: '700', letterSpacing: 0.4 },
  titleDark: { color: '#06120B' },
  titleAccent: { color: colors.accent },
  titleGhost: { color: colors.textSecondary },
  subtitle: { fontSize: 11, color: '#3B443D', marginTop: 2, fontWeight: '600' },
});
