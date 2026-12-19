import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

export default function ContactRow({ contact, onEdit, onRemove, onTest, onPrimary }) {
  return (
    <View style={styles.row}>
      <View style={styles.initial}><Text style={styles.initialText}>{contact.contact_name?.[0]?.toUpperCase() || '?'}</Text></View>
      <View style={styles.info}>
        <Text style={styles.name}>{contact.contact_name}</Text>
        <Text style={styles.meta}>{contact.phone} · {contact.relationship}</Text>
      </View>
      <View style={styles.actions}>
        <View style={styles.miniActions}>
          <Ionicons name="create" size={16} color={colors.accent} onPress={onEdit} style={styles.iconBtn} />
          <Ionicons name="paper-plane" size={16} color={colors.accentSoft} onPress={onTest} style={styles.iconBtn} />
          <Ionicons name="trash" size={16} color={colors.danger} onPress={onRemove} style={styles.iconBtn} />
        </View>
        <View style={styles.primaryRow}>
          <Text style={styles.primaryLabel}>PRIMARY</Text>
          <Switch
            value={Boolean(contact.is_primary)}
            onValueChange={onPrimary}
            trackColor={{ true: '#1E5A36', false: '#1B221D' }}
            thumbColor={contact.is_primary ? colors.accent : '#6D766F'}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: 16, padding: 14, marginBottom: 12,
  },
  initial: {
    width: 42, height: 42, borderRadius: 14, backgroundColor: '#0F1A12',
    borderColor: '#1E3A28', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  initialText: { color: colors.accent, fontWeight: '800', fontSize: 15 },
  info: { flex: 1 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  actions: { alignItems: 'flex-end', gap: 6 },
  miniActions: { flexDirection: 'row', gap: 14 },
  iconBtn: { padding: 4 },
  primaryRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  primaryLabel: { color: '#5A645D', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
});
