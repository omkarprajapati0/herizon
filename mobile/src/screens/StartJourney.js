import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, Screen, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { DEMO_START, DEMO_DEST, DEMO_TRANSPORT_TYPES, DEMO_ROUTE_POINTS } from '../constants/demoRoutes';
import { capabilities } from '../constants/config';
import { haversineM } from '../utils/geo';

// Journey setup: start point (auto-detected), destination, transport type,
// optional driver/vehicle details, guardians to notify and expected duration.
export default function StartJourney() {
  const navigation = useNavigation();
  const { contacts, startJourney } = useApp();
  const [startLabel, setStartLabel] = useState(capabilities.demo ? DEMO_START.label : '');
  const [startCoord, setStartCoord] = useState(
    capabilities.demo ? { latitude: DEMO_START.latitude, longitude: DEMO_START.longitude } : null,
  );
  const [destKey, setDestKey] = useState(null);
  const [transport, setTransport] = useState('uber');
  const [driverName, setDriverName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [durationMin, setDurationMin] = useState('25');
  const [selected, setSelected] = useState(
    contacts.filter((c) => c.is_primary).map((c) => c.id),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const destinations = useMemo(() => [
    { key: 'office', label: DEMO_DEST.label, latitude: DEMO_DEST.latitude, longitude: DEMO_DEST.longitude },
    { key: 'station', label: 'City railway station', latitude: 12.9784, longitude: 77.6408 },
    { key: 'airport', label: 'Airport terminal', latitude: 13.1979, longitude: 77.7063 },
  ], []);
  const destination = destinations.find((d) => d.key === destKey);

  useEffect(() => {
    if (!capabilities.demo && !startCoord) {
      (async () => {
        const { getCurrentFix } = await import('../services/locationService');
        const fix = await getCurrentFix();
        if (fix) {
          setStartCoord({ latitude: fix.latitude, longitude: fix.longitude });
          setStartLabel(`Current GPS position (${fix.latitude.toFixed(4)}, ${fix.longitude.toFixed(4)})`);
        } else {
          setStartLabel('No GPS fix — enter your boarding point manually');
        }
      })();
    }
  }, []);

  const toggleContact = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const begin = async () => {
    setError(null);
    if (!destination) return setError('Choose where you are travelling to.');
    if (!startCoord) return setError('A start coordinate is required for route monitoring.');
    if (!selected.length) return setError('Select at least one guardian to notify.');
    const minutes = parseInt(durationMin, 10);
    if (!Number.isFinite(minutes) || minutes < 2 || minutes > 300) {
      return setError('Expected duration must be between 2 and 300 minutes.');
    }
    setBusy(true);
    try {
      const approxDistanceM = haversineM(startCoord, destination);
      await startJourney({
        startLocation: startLabel || 'Boarding point',
        startLatitude: startCoord.latitude,
        startLongitude: startCoord.longitude,
        destination: destination.label,
        destLatitude: destination.latitude,
        destLongitude: destination.longitude,
        transportType: transport,
        driverName: driverName.trim() || null,
        vehicleNumber: vehicleNumber.trim() || null,
        contactIds: selected,
        expectedDurationSec: minutes * 60,
        routePoints: capabilities.demo ? DEMO_ROUTE_POINTS : null,
      });
      navigation.replace('ActiveJourney');
    } catch (e) {
      setError(e.message || 'Could not start the journey.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card title="Where are you travelling?">
        <View style={styles.startBox}>
          <Ionicons name="locate" size={16} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.boxLabel}>STARTING FROM</Text>
            <Text style={styles.boxValue}>{startLabel || 'Detecting your location…'}</Text>
          </View>
        </View>
        <Text style={styles.fieldLabel}>DESTINATION</Text>
        <View style={styles.destGrid}>
          {destinations.map((d) => (
            <TouchableOpacity
              key={d.key}
              style={[styles.destChip, destKey === d.key && styles.destChipActive]}
              onPress={() => setDestKey(d.key)}
            >
              <Text style={[styles.destText, destKey === d.key && styles.destTextActive]}>{d.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.fieldLabel}>TRANSPORT</Text>
        <View style={styles.destGrid}>
          {DEMO_TRANSPORT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.destChip, transport === t.id && styles.destChipActive]}
              onPress={() => setTransport(t.id)}
            >
              <Text style={[styles.destText, transport === t.id && styles.destTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      <Card title="Ride details (optional)">
        <TextField label="Driver name" icon="person" value={driverName} onChangeText={setDriverName} placeholder="Shown to guardians" autoCapitalize="words" />
        <TextField label="Vehicle number" icon="car" value={vehicleNumber} onChangeText={setVehicleNumber} placeholder="KA 01 AB 1234" autoCapitalize="characters" />
        <TextField label="Expected duration (minutes)" icon="timer" value={durationMin} onChangeText={setDurationMin} keyboardType="number-pad" placeholder="25" />
      </Card>

      <Card title="Notify guardians">
        {contacts.length === 0 && (
          <Text style={styles.body}>Add a trusted contact first from the Guardians tab.</Text>
        )}
        {contacts.map((c) => {
          const on = selected.includes(c.id);
          return (
            <TouchableOpacity key={c.id} style={styles.contactRow} onPress={() => toggleContact(c.id)}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={20} color={on ? colors.accent : '#5A645D'} />
              <View style={{ flex: 1 }}>
                <Text style={styles.contactName}>{c.contact_name}{c.is_primary ? ' · primary' : ''}</Text>
                <Text style={styles.contactMeta}>{c.phone}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AppButton title="START SAFE JOURNEY" onPress={begin} loading={busy} />
      {!capabilities.demo && (
        <Text style={styles.note}>
          Route geometry comes from the Google Directions API when configured;
          otherwise a simplified corridor is used with widened thresholds.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  startBox: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 16 },
  boxLabel: { color: colors.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  boxValue: { color: colors.text, fontSize: 13, marginTop: 3 },
  fieldLabel: { color: colors.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  destGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  destChip: {
    backgroundColor: '#101613', borderColor: colors.border, borderWidth: 1,
    borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14,
  },
  destChipActive: { borderColor: colors.accent, backgroundColor: '#0E2417' },
  destText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  destTextActive: { color: colors.accent },
  contactRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 },
  contactName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  contactMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  body: typography.body,
  error: { color: colors.danger, fontSize: 12, marginBottom: 10 },
  note: { color: '#5A645D', fontSize: 11, marginTop: 10, textAlign: 'center' },
});
