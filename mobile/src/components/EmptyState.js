import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

export default function EmptyState({ icon = 'leaf', title, body, action }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={26} color={colors.accent} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 28 },
  iconWrap: {
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: '#0F1A12', borderColor: '#1E3A28', borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  title: { color: colors.text, fontSize: 15, fontWeight: '700' },
  body: {
    color: colors.textSecondary, fontSize: 13, textAlign: 'center',
    marginTop: 6, lineHeight: 18, paddingHorizontal: 12,
  },
});
