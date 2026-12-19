import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, EmptyState, Loading, RiskGauge, Screen, TimelineEvent } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import * as dataService from '../services/dataService';
import { formatTimestamp, metresLabel } from '../utils/format';

// Evidence timeline for one journey (or incident): starts, deviations, stops,
// verification outcomes, SOS activations and notification records.
export default function IncidentDetails({ route }) {
  const navigation = useNavigation();
  const { session } = useApp();
  const [data, setData] = useState(null);
  const [riskSnapshot, setRiskSnapshot] = useState(null);

  useEffect(() => {
    (async () => {
      const detail = await dataService.journeyDetail(session, route?.params?.journeyId);
      setData(detail);
      const events = detail.events || [];
      const withRisk = [...events].reverse().find((e) => e.risk_score !== null && e.risk_score !== undefined);
      if (withRisk) {
        setRiskSnapshot({ score: withRisk.risk_score, level: withRisk.risk_level, signals: withRisk.signals || [], engine: 'recorded' });
      }
    })();
  }, [route?.params?.journeyId]);

  if (!data) return <Screen><Loading label="Loading timeline…" /></Screen>;
  const { journey, events } = data;

  if (!journey) {
    return (
      <Screen>
        <Card>
          <EmptyState icon="warning" title="Record unavailable" body="This journey could not be loaded from the configured backend." />
        </Card>
      </Screen>
    );
  }

  const locations = data.locations || [];

  return (
    <Screen>
      <Card title="Journey summary">
        <Row label="From" value={journey.start_location} />
        <Row label="To" value={journey.destination} />
        <Row label="Transport" value={journey.transport_type?.toUpperCase()} />
        <Row label="Started" value={formatTimestamp(journey.started_at)} />
        <Row label="Ended" value={formatTimestamp(journey.ended_at)} />
        {journey.driver_name ? <Row label="Driver" value={journey.driver_name} /> : null}
        {journey.vehicle_number ? <Row label="Vehicle" value={journey.vehicle_number} /> : null}
        <Row label="Status" value={journey.status?.toUpperCase()} />
        <Row label="GPS fixes recorded" value={String(locations.length)} />
        {journey.demo ? <Row label="Data source" value="labelled demo data" /> : null}
      </Card>

      {riskSnapshot && (
        <Card title="Last recorded assessment">
          <RiskGauge risk={riskSnapshot} />
        </Card>
      )}

      <Card title="Evidence timeline">
        {events.length ? (
          events.map((e) => <TimelineEvent key={e.id} event={e} />)
        ) : (
          <Text style={typography.body}>No monitoring events were recorded for this journey.</Text>
        )}
      </Card>
    </Screen>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value ?? '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 14 },
  label: { color: colors.textSecondary, fontSize: 12 },
  value: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
});
