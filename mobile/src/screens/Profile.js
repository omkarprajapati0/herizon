import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, Screen, SectionHeader, StatusPill } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { appConfig } from '../constants/config';

export default function Profile() {
  const navigation = useNavigation();
  const { session, contacts, journeys, incidents, pinsReady, safetyStatus, signOutUser } = useApp();

  return (
    <Screen>
      <Card title="Account">
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={26} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{session?.email || 'HERIZON passenger'}</Text>
            <StatusPill label={safetyStatus.label} tone={safetyStatus.tone} style={{ marginTop: 8 }} />
          </View>
        </View>
        <Row label="Guardians" value={String(contacts.length)} />
        <Row label="Journeys recorded" value={String(journeys.length)} />
        <Row label="Incidents recorded" value={String(incidents.length)} />
        <Row label="Safety PINs" value={pinsReady ? 'Configured' : 'Not configured'} />
        <Row label="Mode" value={appConfig.demoMode ? 'Labelled demo mode' : 'Live mode'} />
      </Card>

      <SectionHeader title="Security & safety" />
      <Card>
        <AppButton title="Configure safety PINs" variant="secondary" onPress={() => navigation.navigate('SafetyPin')} />
        <View style={{ height: 10 }} />
        <AppButton
          title={`Call emergency number ${appConfig.emergencyNumber}`}
          variant="danger"
          onPress={() => Linking.openURL(`tel:${appConfig.emergencyNumber}`)}
        />
      </Card>

      <SectionHeader title="More" />
      <Card>
        <LinkRow icon="settings-outline" label="Settings" onPress={() => navigation.navigate('Settings')} />
        <LinkRow icon="lock-closed" label="Privacy & permissions" onPress={() => navigation.navigate('PrivacyPermissions')} />
        <LinkRow icon="book" label="Safety tips" onPress={() => navigation.navigate('SafetyTips')} />
        <LinkRow icon="information-circle" label="About HERIZON" onPress={() => navigation.navigate('About')} />
        {appConfig.demoMode && (
          <LinkRow icon="flask" label="Demo scenarios" onPress={() => navigation.navigate('DemoPanel')} />
        )}
      </Card>

      <AppButton title="Sign out" variant="ghost" onPress={signOutUser} />
    </Screen>
  );
}

function LinkRow({ icon, label, onPress }) {
  return (
    <Text style={styles.linkRow} onPress={onPress}>
      <Ionicons name={icon} size={16} color={colors.accent} />  {label}
    </Text>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 16 },
  avatar: {
    width: 52, height: 52, borderRadius: 18, backgroundColor: '#0F1A12',
    borderColor: '#1E3A28', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rowLabel: { color: colors.textSecondary, fontSize: 12 },
  rowValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  linkRow: { color: colors.text, fontSize: 14, fontWeight: '600', paddingVertical: 10 },
});
