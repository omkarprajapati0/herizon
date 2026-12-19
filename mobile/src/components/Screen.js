import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';

// Base screen surface. scroll={false} renders a plain flex view (maps etc).
export default function Screen({ children, scroll = true, padding = true, style }) {
  const container = [styles.base, padding && styles.pad, style];
  if (!scroll) return <SafeAreaView style={container}>{children}</SafeAreaView>;
  return (
    <SafeAreaView style={styles.base}>
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={[styles.scrollContent, padding && styles.pad, style]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 20 },
  scrollContent: { paddingTop: 16, paddingBottom: 48, backgroundColor: colors.bg, flexGrow: 1 },
});
