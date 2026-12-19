import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen, HerizonLogo } from '../components';
import { colors, typography } from '../constants/theme';
import { appConfig } from '../constants/config';
export default function Splash() {
  return (
    <Screen scroll={false} style={styles.center}>
      <View style={styles.center}>
        <HerizonLogo size={64} showTagline />
        <Text style={styles.team}>ACCIDENTAL ENGINEERS</Text>
        <View style={styles.footer}>
          <Text style={styles.note}>
            {appConfig.demoMode
              ? 'DEMO MODE · simulated events are labelled'
              : 'Live mode'}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  team: { ...typography.label, marginTop: 26 },
  footer: { position: 'absolute', bottom: 40 },
  note: { color: '#5A645D', fontSize: 11, letterSpacing: 0.5 },
});
