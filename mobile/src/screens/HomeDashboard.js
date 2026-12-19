import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton, Card, HerizonLogo, JourneyCard, Screen, SectionHeader, SOSButton, StatusPill,
} from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import * as locationService from '../services/locationService';
import { capabilities, appConfig } from '../constants/config';
import { DEMO_START } from '../constants/demoRoutes';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function HomeDashboard() {
  const navigation = useNavigation();
  const app = useApp();
  const {
    session, safetyStatus, activeJourney, journeys, contacts, monitor, activeIncident,
  } = app;
  const [locationLabel, setLocationLabel] = useState('Location permission not granted yet');

  useEffect(() => {
    (async () => {
      const fg = await locationService.requestForegroundPermission();
      if (!fg.granted) {
        setLocationLabel('Foreground location denied — enable it for live tracking');
        return;
      }
      if (capabilities.demo) {
        setLocationLabel(`Simulated demo origin · ${DEMO_START.label}`);
        return;
      }
      const fix = await locationService.getCurrentFix();
      setLocationLabel(fix
        ? `Current position ${fix.latitude.toFixed(4)}, ${fix.longitude.toFixed(4)}`
        : 'No GPS fix available right now');
    })();
  }, []);

  const recent = journeys.slice(0, 3);
  const primaries = contacts.filter((c) => c.is_primary);

  return (
    <Screen>
      <View style={styles.header}>
        <HerizonLogo size={40} />
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <Text style={styles.greeting}>{greeting()}</Text>
      <Text style={styles.profileName}>{session?.email || 'HERIZON passenger'}</Text>
      <Text style={styles.location}>{locationLabel}</Text>

      <View style={styles.statusRow}>
        <StatusPill label={safetyStatus.label} tone={safetyStatus.tone} />
        {activeIncident?.status === 'active' && (
          <StatusPill label="INCIDENT OPEN" tone="danger" />
        )}
      </View>

      {activeJourney ? (
        <Card title="Journey in progress">
          <Text style={styles.journeyLine}>To {activeJourney.destination}</Text>
          <Text style={styles.journeyMeta}>
            {activeJourney.transport_type?.toUpperCase()} · started {new Date(activeJourney.started_at).toLocaleTimeString()}
          </Text>
          <AppButton
            title="Open live monitoring"
            onPress={() => navigation.navigate('ActiveJourney')}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : (
        <TouchableOpacity
          style={styles.startCta}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('StartJourney')}
        >
          <Ionicons name="navigate" size={22} color="#06120B" />
          <View>
            <Text style={styles.startTitle}>START SAFE JOURNEY</Text>
            <Text style={styles.startSub}>Arm monitoring before you board</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={{ marginTop: 16 }}>
        <SOSButton
          onPress={() => navigation.navigate('EmergencyMode')}
          label="SOS"
          hint="Opens the emergency console"
        />
      </View>

      <SectionHeader title="Guardian network" action={
        <Text style={styles.link} onPress={() => navigation.navigate('GuardiansTab')}>Manage</Text>
      } />
      <Card>
        <View style={styles.guardianRow}>
          <View style={styles.guardianStat}>
            <Text style={styles.statNumber}>{contacts.length}</Text>
            <Text style={styles.statLabel}>guardians</Text>
          </View>
          <View style={styles.guardianStat}>
            <Text style={styles.statNumber}>{primaries.length}</Text>
            <Text style={styles.statLabel}>primary contacts</Text>
          </View>
          <View style={styles.guardianStat}>
            <Text style={styles.statNumber}>{monitor.risk.score}</Text>
            <Text style={styles.statLabel}>live risk score</Text>
          </View>
        </View>
        <Text style={styles.guardianNote}>
          {contacts.length
            ? `Primary: ${primaries.map((c) => c.contact_name).join(', ') || contacts[0].contact_name}`
            : 'Add a trusted contact before your first journey.'}
        </Text>
      </Card>

      <SectionHeader title="Recent journeys" action={
        <Text style={styles.link} onPress={() => navigation.navigate('JourneysTab')}>See all</Text>
      } />
      {recent.length ? (
        recent.map((j) => (
          <JourneyCard key={j.id} journey={j} onPress={() => navigation.navigate('IncidentDetails', { journeyId: j.id })} />
        ))
      ) : (
        <Card>
          <Text style={styles.emptyBody}>
            No journeys yet. Your first safe journey with HERIZON is one tap away.
          </Text>
        </Card>
      )}

      <SectionHeader title="Safety today" />
      <Card>
        <Text style={styles.tipTitle}>Share your trip inside the cab too</Text>
        <Text style={styles.emptyBody}>
          Keep the app's verification prompt reachable and share cab details in your chat as a second layer.
        </Text>
        <AppButton title="Open safety tips" variant="secondary" onPress={() => navigation.navigate('SafetyTips')} />
      </Card>

      <View style={styles.quickLinks}>
        <QuickLink icon="key" label="Safety PIN" onPress={() => navigation.navigate('SafetyPin')} />
        <QuickLink icon="lock-closed" label="Privacy" onPress={() => navigation.navigate('PrivacyPermissions')} />
        <QuickLink icon="information-circle" label="About" onPress={() => navigation.navigate('About')} />
        {appConfig.demoMode && (
          <QuickLink icon="flask" label="Demo scenarios" onPress={() => navigation.navigate('DemoPanel')} />
        )}
      </View>
    </Screen>
  );
}

function QuickLink({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.quick} onPress={onPress}>
      <Ionicons name={icon} size={16} color={colors.accent} />
      <Text style={styles.quickLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  greeting: { ...typography.h2, marginTop: 26 },
  profileName: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  location: { color: '#5A645D', fontSize: 12, marginTop: 6 },
  statusRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  startCta: {
    backgroundColor: colors.accent,
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  startTitle: { color: '#06120B', fontSize: 17, fontWeight: '900', letterSpacing: 1 },
  startSub: { color: '#1B3A26', fontSize: 12, marginTop: 2, fontWeight: '600' },
  journeyLine: { color: colors.text, fontSize: 15, fontWeight: '700' },
  journeyMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  guardianRow: { flexDirection: 'row', gap: 18 },
  guardianStat: { flex: 1 },
  statNumber: { color: colors.accent, fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.textSecondary, fontSize: 11, marginTop: 2 },
  guardianNote: { color: colors.textSecondary, fontSize: 12, marginTop: 10 },
  link: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  emptyBody: { ...typography.body },
  tipTitle: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 6 },
  quickLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  quick: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14,
  },
  quickLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
});
