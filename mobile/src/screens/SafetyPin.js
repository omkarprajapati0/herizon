import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, PinPad, Screen, SectionHeader, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { isPin } from '../utils/validators';

// Safety PIN surface: set a normal PIN and an emergency (fake) PIN, then use
// the pad to unlock. Entering the emergency PIN silently activates emergency
// mode while the screen behaves exactly like a normal unlock.
export default function SafetyPin() {
  const navigation = useNavigation();
  const { pinsReady, configurePins, submitPin } = useApp();
  const [normalPin, setNormalPin] = useState('');
  const [emergencyPin, setEmergencyPin] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError(null);
    if (!isPin(normalPin) || !isPin(emergencyPin)) {
      return setError('Both PINs must be 4-6 digits.');
    }
    if (normalPin === emergencyPin) {
      return setError('The emergency PIN must differ from the normal PIN.');
    }
    setBusy(true);
    await configurePins(normalPin.trim(), emergencyPin.trim());
    setBusy(false);
    setStatus('Safety PINs configured.');
    setNormalPin('');
    setEmergencyPin('');
  };

  const unlock = async (pin) => {
    const result = await submitPin(pin);
    setStatus(result === 'normal' ? 'Unlocked.' : result ? 'Unlocked.' : 'PIN did not match.');
    if (result === 'normal') {
      // Silent emergency activation already happened; keep the screen neutral.
      navigation.replace('Main');
    }
  };

  return (
    <Screen>
      {!pinsReady ? (
        <>
          <SectionHeader title="Configure safety PINs" />
          <Card>
            <Text style={typography.body}>
              The normal PIN unlocks the safety surface. The emergency PIN does
              the same visibly, while silently activating emergency mode and
              notifying your guardians — the screen shows no emergency
              confirmation on purpose.
            </Text>
            <View style={{ height: 14 }} />
            <TextField label="Normal PIN" icon="key" value={normalPin} onChangeText={setNormalPin} keyboardType="number-pad" maxLength={6} secure placeholder="4-6 digits" />
            <TextField label="Emergency (fake) PIN" icon="flash" value={emergencyPin} onChangeText={setEmergencyPin} keyboardType="number-pad" maxLength={6} secure placeholder="4-6 digits" />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <AppButton title="Save PINs" onPress={save} loading={busy} />
          </Card>
        </>
      ) : (
        <>
          <SectionHeader title="Enter your safety PIN" />
          <Card>
            <PinPad length={4} onComplete={unlock} />
            {status ? <Text style={styles.status}>{status}</Text> : null}
            <Text style={styles.note}>
              PINs are hashed locally and stored only under your authenticated
              profile; the emergency PIN produces no visible alarm on screen.
            </Text>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  status: { color: colors.accent, fontSize: 13, textAlign: 'center', marginTop: 12 },
  note: { color: '#5A645D', fontSize: 11, textAlign: 'center', marginTop: 14, lineHeight: 15 },
});
