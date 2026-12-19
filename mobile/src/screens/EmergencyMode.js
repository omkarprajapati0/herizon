import React, { useEffect, useState } from 'react';
import { Linking, TouchableOpacity, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, Screen, TimelineEvent, StatusPill } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import * as dataService from '../services/dataService';
import { mapsLink } from '../utils/geo';
import { formatTimestamp } from '../utils/format';
import { appConfig } from '../constants/config';

// Emergency console: incident details, guardian dispatch record, one-tap 112
// calling, last known location sharing and the incident timeline.
export default function EmergencyMode() {
  const navigation = useNavigation();
  const app = useApp();
  const { activeIncident, monitor, contacts, resolveEmergency, triggerSos, activeJourney } = app;
  const [timeline, setTimeline] = useState([]);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!activeJourney) return;
      const detail = await dataService.journeyDetail(app.session, activeJourney.id);
      setTimeline(detail.events || []);
    })();
  }, [activeJourney?.id, activeIncident?.id]);

  const callEmergencyNumber = async () => {
    const number = `tel:${appConfig.emergencyNumber}`;
    const supported = await Linking.canOpenURL(number).catch(() => false);
    if (supported) await Linking.openURL(number);
  };

  const loc = activeIncident?.last_known_latitude != null
    ? { latitude: activeIncident.last_known_latitude, longitude: activeIncident.last_known_longitude }
    : monitor.lastFix
      ? { latitude: monitor.lastFix.latitude, longitude: monitor.lastFix.longitude }
      : null;

  return (
    <Screen>
      <View style={styles.header}>
        <StatusPill label="EMERGENCY ACTIVATED" tone="danger" />
        <Text style={styles.title}>Emergency console</Text>
        <Text style={styles.body}>
          {activeIncident
            ? 'An incident record is open. Guardians have been notified through every configured channel.'
            : 'No incident is currently open. Activate only when you genuinely need help.'}
        </Text>
      </View>

      {!activeIncident && (
        <AppButton
          title="ACTIVATE EMERGENCY NOW"
          variant="danger"
          onPress={async () => { await triggerSos('manual_sos'); }}
        />
      )}

      <AppButton
        title={`CALL ${appConfig.emergencyNumber} NOW`}
        variant="secondary"
        onPress={callEmergencyNumber}
        subtitle="Native phone dialer"
        style={{ marginTop: activeIncident ? 0 : 10 }}
      />

      {activeIncident && (
        <>
          <Card title="Incident record">
            <Row label="Incident type" value={activeIncident.incident_type?.replace(/_/g, ' ').toUpperCase()} />
            <Row label="Activated" value={formatTimestamp(activeIncident.created_at)} />
            <Row label="Status" value={activeIncident.status.toUpperCase()} />
            {loc && (
              <Row
                label="Last known location"
                value={`${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`}
                link={mapsLink(loc.latitude, loc.longitude)}
              />
            )}
            {activeJourney && (
              <>
                <Row label="Destination" value={activeJourney.destination} />
                <Row label="Transport" value={activeJourney.transport_type?.toUpperCase()} />
                {activeJourney.driver_name ? <Row label="Driver" value={activeJourney.driver_name} /> : null}
                {activeJourney.vehicle_number ? <Row label="Vehicle" value={activeJourney.vehicle_number} /> : null}
              </>
            )}
          </Card>

          <Card title="Guardians notified">
            {contacts.length === 0 && (
              <Text style={styles.body}>No guardians are configured on this account.</Text>
            )}
            {contacts.map((c) => (
              <View key={c.id} style={styles.guardianRow}>
                <Ionicons name="person-circle" size={18} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.guardianName}>{c.contact_name}</Text>
                  <Text style={styles.guardianMeta}>{c.phone}</Text>
                </View>
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${c.phone}`)}>
                  <Ionicons name="call" size={18} color={colors.accentSoft} />
                </TouchableOpacity>
              </View>
            ))}
            <Text style={styles.disclaimer}>
              Delivery status is recorded per channel in the Alerts tab. Channels
              that are not configured report as failed — nothing is claimed as delivered.
            </Text>
          </Card>

          <Card title="Incident timeline">
            {timeline.length ? (
              timeline.slice(0, 8).map((e) => <TimelineEvent key={e.id} event={e} />)
            ) : (
              <Text style={styles.body}>Loading timeline…</Text>
            )}
          </Card>

          <AppButton
            title="I AM SAFE — RESOLVE INCIDENT"
            onPress={async () => {
              setResolving(true);
              await resolveEmergency();
              setResolving(false);
              navigation.navigate('HomeTab');
            }}
            loading={resolving}
          />
        </>
      )}
    </Screen>
  );
}

function Row({ label, value, link }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        {link ? (
          <Text style={styles.rowLink} onPress={() => Linking.openURL(link)}>{value}</Text>
        ) : (
          <Text style={styles.rowValue}>{value}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 24, marginBottom: 18 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 14 },
  body: { ...typography.body, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, gap: 12 },
  rowLabel: { color: colors.textSecondary, fontSize: 12 },
  rowValue: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  rowLink: { color: colors.accent, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  guardianRow: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 },
  guardianName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  guardianMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  disclaimer: { color: '#5A645D', fontSize: 11, marginTop: 6, lineHeight: 16 },
});
