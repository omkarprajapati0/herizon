import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, Screen, SectionHeader } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { appConfig, capabilities } from '../constants/config';
import { backendHealth } from '../services/apiClient';

export default function Settings() {
  const navigation = useNavigation();
  const { backgroundStatus, requestBackgroundMonitoring } = useApp();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    backendHealth().then((h) => setHealth(h.reachable ? h : { reachable: false }));
  }, []);

  return (
    <Screen>
      <SectionHeader title="Integrations" />
      <Card>
        <Row label="Supabase credentials" value={capabilities.supabase ? 'Configured' : 'Not configured'} />
        <Row label="Backend service" value={health?.reachable ? `Reachable (demo=${health.demoMode})` : 'Not reachable / not configured'} />
        <Row label="Directions API" value="Handled by the backend when GOOGLE_MAPS_API_KEY is set" />
        <Row label="Push / SMS channels" value="Dispatched by the backend when FCM/SMS credentials are set" />
        <Row label="App mode" value={appConfig.demoMode ? 'Labelled demo mode' : 'Live mode'} />
      </Card>

      <SectionHeader title="Location monitoring" />
      <Card>
        <Row label="Background monitoring" value={backgroundStatus.granted ? 'Active' : backgroundStatus.requested ? 'Unavailable' : 'Not requested yet'} />
        {backgroundStatus.reason ? (
          <Text style={styles.reason}>{backgroundStatus.reason}</Text>
        ) : (
          <Text style={styles.reason}>
            Background location lets HERIZON keep watching your route with the
            phone locked. Granting it is your choice; monitoring continues in
            the foreground when denied.
          </Text>
        )}
        <AppButton title="Request background monitoring" variant="secondary" onPress={requestBackgroundMonitoring} />
      </Card>

      <SectionHeader title="Privacy" />
      <Card>
        <Text style={typography.body}>
          Precise coordinates are retained for a limited window and purged by
          the backend retention job. Guardians only ever receive token-gated
          snapshots you authorised.
        </Text>
        <View style={{ height: 12 }} />
        <AppButton title="Open privacy & permissions" variant="secondary" onPress={() => navigation.navigate('PrivacyPermissions')} />
      </Card>

      {appConfig.demoMode && (
        <>
          <SectionHeader title="Judging demo" />
          <Card>
            <Text style={typography.body}>
              Demo mode runs clearly-labelled simulated GPS and notification
              events so all five scenarios can be demonstrated without credentials.
            </Text>
            <View style={{ height: 12 }} />
            <AppButton title="Open demo scenarios" onPress={() => navigation.navigate('DemoPanel')} />
          </Card>
        </>
      )}
    </Screen>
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
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 14 },
  rowLabel: { color: colors.textSecondary, fontSize: 12, flexShrink: 1 },
  rowValue: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  reason: { color: '#5A645D', fontSize: 11, lineHeight: 16, marginVertical: 10 },
});
