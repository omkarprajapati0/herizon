import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import JourneyMap from '../components/JourneyMap';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, RiskGauge, Screen, SOSButton, StatusPill } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { parseRoutePolyline } from '../utils/geo';
import { formatClock, metresLabel } from '../utils/format';
import { DEMO_ROUTE_POINTS, DEMO_START, DEMO_DEST } from '../constants/demoRoutes';

// Live monitoring console: planned route, live position, timer, distance
// remaining, explainable risk state, verification entry and SOS controls.
export default function ActiveJourney() {
  const navigation = useNavigation();
  const {
    activeJourney, monitor, safetyStatus, activeIncident, confirmArrival, isOnline,
  } = useApp();

  if (!activeJourney) {
    return (
      <Screen>
        <Card title="No active journey">
          <Text style={typography.body}>Start a safe journey from the home dashboard first.</Text>
          <AppButton title="Back home" onPress={() => navigation.navigate('HomeTab')} />
        </Card>
      </Screen>
    );
  }

  const route = parseRoutePolyline(activeJourney.route_polyline) || DEMO_ROUTE_POINTS;
  const dest = {
    latitude: activeJourney.dest_latitude ?? DEMO_DEST.latitude,
    longitude: activeJourney.dest_longitude ?? DEMO_DEST.longitude,
  };
  const position = monitor.lastFix || {
    latitude: activeJourney.start_latitude ?? DEMO_START.latitude,
    longitude: activeJourney.start_longitude ?? DEMO_START.longitude,
  };
  const simulated = Boolean(monitor.lastFix?.simulated);

  return (
    <View style={styles.root}>
      <JourneyMap style={styles.map} route={route} position={position}
        dest={dest} destination={activeJourney.destination} />

      <View style={styles.sheet}>
        <View style={styles.sheetTop}>
          <View>
            <Text style={styles.destination}>{activeJourney.destination}</Text>
            <Text style={styles.sub}>
              {activeJourney.transport_type?.toUpperCase()}
              {activeJourney.driver_name ? ` · ${activeJourney.driver_name}` : ''}
              {activeJourney.vehicle_number ? ` · ${activeJourney.vehicle_number}` : ''}
            </Text>
          </View>
          <StatusPill label={safetyStatus.label} tone={safetyStatus.tone} />
        </View>

        <View style={styles.statRow}>
          <Stat label="Timer" value={formatClock(monitor.elapsedSec)} />
          <Stat label="Remaining" value={metresLabel(monitor.distanceRemainingM)} />
          <Stat label="Off route" value={metresLabel(monitor.deviationM)} />
        </View>

        {!isOnline && (
          <View style={styles.offline}>
            <Ionicons name="cloud-offline" size={14} color={colors.warn} />
            <Text style={styles.offlineText}>
              Offline — showing last known position; monitoring events are queued locally.
            </Text>
          </View>
        )}
        {simulated && (
          <View style={styles.simulated}>
            <Ionicons name="flask" size={14} color={colors.warn} />
            <Text style={styles.offlineText}>
              SIMULATED GPS (demo scenario) — not device location.
            </Text>
          </View>
        )}

        <Card title="Live risk assessment">
          <RiskGauge risk={monitor.risk} />
        </Card>

        {monitor.promptPending && (
          <TouchableOpacity style={styles.verifyCta} onPress={() => navigation.navigate('SafetyVerification')}>
            <Ionicons name="help-circle" size={18} color={colors.warn} />
            <Text style={styles.verifyText}>Everything okay? Respond to the safety check</Text>
          </TouchableOpacity>
        )}

        {activeIncident?.status === 'active' && (
          <AppButton
            title="Open emergency console"
            variant="danger"
            onPress={() => navigation.navigate('EmergencyMode')}
            style={{ marginBottom: 10 }}
          />
        )}

        <SOSButton onPress={() => navigation.navigate('EmergencyMode')} hint="Emergency console with one-tap 112 calling" />

        <AppButton
          title="I HAVE ARRIVED SAFELY"
          variant="secondary"
          onPress={async () => {
            await confirmArrival();
            navigation.navigate('HomeTab');
          }}
          style={{ marginTop: 10 }}
        />
      </View>
    </View>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  map: { flex: 1 },
  sheet: {
    backgroundColor: 'rgba(8,11,10,0.97)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 40,
    marginTop: -24,
  },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  destination: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sub: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  statRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 12 },
  statLabel: { color: colors.textSecondary, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  statValue: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 4 },
  offline: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  simulated: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  offlineText: { color: colors.warn, fontSize: 11 },
  verifyCta: {
    flexDirection: 'row', gap: 10, alignItems: 'center',
    backgroundColor: '#2A1F0E', borderColor: '#4A3A1A', borderWidth: 1,
    borderRadius: 14, padding: 14, marginBottom: 12,
  },
  verifyText: { color: colors.warn, fontSize: 13, fontWeight: '700', flex: 1 },
});
