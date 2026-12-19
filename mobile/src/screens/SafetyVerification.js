import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, RiskGauge, Screen } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';

// Discreet safety verification: "Everything okay?" with I'M SAFE / NEED HELP.
// Non-response is handled by the monitoring loop (reminder + escalation
// countdown); this screen is the passenger-facing response surface.
export default function SafetyVerification() {
  const navigation = useNavigation();
  const { monitor, respondVerification } = useApp();

  const respond = async (choice) => {
    await respondVerification(choice);
    if (choice === 'help') {
      navigation.replace('EmergencyMode');
      return;
    }
    navigation.goBack();
  };

  return (
    <View style={styles.overlay}>
      <Screen style={{ backgroundColor: 'rgba(8,11,10,0.86)' }}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Everything okay?</Text>
          <Text style={styles.body}>
            We noticed an unusual change in your journey. Your answer is logged
            to the journey timeline. If you do not respond, HERIZON sends one
            reminder and then starts the escalation countdown.
          </Text>

          <Card title="Why we are asking">
            <RiskGauge risk={monitor.risk} />
          </Card>

          <View style={styles.actions}>
            <AppButton title="I'M SAFE" onPress={() => respond('safe')} />
            <AppButton title="NEED HELP" variant="danger" onPress={() => respond('help')} style={{ marginTop: 10 }} />
            <AppButton title="Dismiss" variant="ghost" onPress={() => navigation.goBack()} style={{ marginTop: 10 }} />
          </View>
          <Text style={styles.note}>
            Accidental prompts can always be dismissed — the alert clears and monitoring continues.
          </Text>
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(8,11,10,0.86)' },
  sheet: { paddingTop: 60 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  body: { ...typography.body, textAlign: 'center', marginTop: 12, marginBottom: 18 },
  actions: { marginTop: 6 },
  note: { color: '#5A645D', fontSize: 11, marginTop: 14, textAlign: 'center' },
});
