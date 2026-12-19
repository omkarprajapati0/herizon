import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { AppButton, Card, Screen, SectionHeader, StatusPill } from '../components';
import { colors, typography } from '../constants/theme';
import * as locationService from '../services/locationService';
import { ensureNotificationPermission } from '../services/notificationService';

// Consent surface: what location data is collected, why, what the OS allows and
// what the user controls. Denied permissions get actionable guidance instead of
// silent failure.
export default function PrivacyPermissions() {
  const [fg, setFg] = useState(null);
  const [bg, setBg] = useState(null);
  const [notif, setNotif] = useState(null);

  return (
    <Screen>
      <SectionHeader title="Location consent" />
      <Card>
        <Text style={typography.body}>
          HERIZON records your GPS position only while a journey you started is
          active. Foreground tracking powers the live map and route deviation
          checks; optional background tracking keeps monitoring going when your
          phone is locked. Precise coordinates are retained for a limited
          window and purged by the backend retention job, and guardian access is
          limited to token-gated snapshots you authorised.
        </Text>
      </Card>

      <SectionHeader title="Permissions" />
      <Card>
        <PermRow title="Foreground location" state={fg} />
        <View style={{ height: 10 }} />
        <AppButton
          title="Request foreground location"
          variant="secondary"
          onPress={async () => {
            const res = await locationService.requestForegroundPermission();
            setFg(res.granted ? 'granted' : 'denied');
          }}
        />
        <View style={{ height: 14 }} />
        <PermRow title="Background location (optional)" state={bg} />
        <View style={{ height: 10 }} />
        <AppButton
          title="Request background location"
          variant="secondary"
          onPress={async () => {
            const res = await locationService.requestBackgroundPermission();
            setBg(res.granted ? 'granted' : 'denied');
            if (res.granted) await locationService.startBackgroundUpdates();
          }}
        />
        <View style={{ height: 14 }} />
        <PermRow title="Safety notifications" state={notif} />
        <View style={{ height: 10 }} />
        <AppButton
          title="Request notification permission"
          variant="secondary"
          onPress={async () => setNotif((await ensureNotificationPermission()) ? 'granted' : 'denied')}
        />
      </Card>

      <SectionHeader title="If permission is denied" />
      <Card>
        <Text style={typography.body}>
          Without foreground location the live map and deviation monitoring stop;
          verification prompts and SOS escalation keep working, using your last
          known fix. You can re-enable location any time from system settings.
        </Text>
        <View style={{ height: 12 }} />
        <AppButton title="Open system settings" variant="ghost" onPress={() => Linking.openSettings()} />
      </Card>

      <SectionHeader title="Platform limits we do not hide" />
      <Card>
        {[
          'Battery optimisation can suspend background fixes on some devices.',
          'If the OS terminates the app, background updates stop until you reopen HERIZON.',
          'Tunnels, basements and dead zones interrupt GPS; gaps are recorded as interruption signals.',
          'No audio recording, volume-button triggers or hidden microphone monitoring exist in this app.',
        ].map((line) => (
          <Text key={line} style={styles.limit}>• {line}</Text>
        ))}
      </Card>
    </Screen>
  );
}

function PermRow({ title, state }) {
  return (
    <View style={styles.permRow}>
      <Text style={styles.permTitle}>{title}</Text>
      {state ? (
        <StatusPill label={state.toUpperCase()} tone={state === 'granted' ? 'accent' : 'danger'} />
      ) : (
        <Text style={styles.permPending}>NOT REQUESTED</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  permRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  permTitle: { color: colors.text, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  permPending: { color: '#5A645D', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  limit: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: 6 },
});
