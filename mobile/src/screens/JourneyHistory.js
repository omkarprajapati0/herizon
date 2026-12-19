import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, EmptyState, JourneyCard, Loading, Screen, SectionHeader } from '../components';
import { colors } from '../constants/theme';
import { useApp } from '../context/AppContext';

// Journey + incident history with entry into each evidence timeline.
export default function JourneyHistory() {
  const navigation = useNavigation();
  const { journeys, incidents, booting, refreshHistories, pinsReady } = useApp();

  useEffect(() => { refreshHistories(); }, []);

  return (
    <Screen>
      {booting ? <Loading label="Loading journeys…" /> : null}
      <SectionHeader title="Journeys" />
      {journeys.length ? (
        journeys.map((j) => (
          <JourneyCard
            key={j.id}
            journey={j}
            onPress={() => navigation.navigate('IncidentDetails', { journeyId: j.id })}
          />
        ))
      ) : (
        <Card>
          <EmptyState icon="map" title="No journeys recorded" body="Journeys appear here with their full evidence timelines once you start travelling." />
        </Card>
      )}

      <SectionHeader title="Emergency incidents" />
      {incidents.length ? (
        incidents.map((i) => (
          <Card key={i.id}>
            <Text style={styles.type}>{i.incident_type?.replace(/_/g, ' ').toUpperCase()}</Text>
            <Text style={styles.meta}>
              {new Date(i.created_at).toLocaleString()} · {i.status.toUpperCase()}
              {i.demo ? ' · labelled demo data' : ''}
            </Text>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.none}>No incidents recorded — that is good news.</Text>
        </Card>
      )}

      {!pinsReady && (
        <Card>
          <Text style={styles.pinNote}>
            Safety PINs are not configured yet. Set a normal PIN and an emergency
            fake PIN from Profile → Safety PIN to enable discreet activation.
          </Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  type: { color: colors.text, fontSize: 13, fontWeight: '800', letterSpacing: 0.6 },
  meta: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  none: { color: colors.textSecondary, fontSize: 13 },
  pinNote: { color: colors.warn, fontSize: 12, lineHeight: 17 },
});
