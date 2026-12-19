import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../global.css';
import { AppProvider, useApp } from './context/AppContext';
import AppNavigator from './navigation/AppNavigator';
import { useJourneyMonitor } from './hooks/useJourneyMonitor';
import { colors, typography } from './constants/theme';
import { readJson, writeJson, KEYS } from './services/storage';

function Root() {
  const app = useApp();
  const [onboarded, setOnboarded] = React.useState(null);
  const navigationRef = React.useRef(null);

  React.useEffect(() => {
    (async () => setOnboarded(Boolean(await readJson(KEYS.onboardingSeen, false))))();
  }, []);

  const markOnboarded = React.useCallback(async () => {
    await writeJson(KEYS.onboardingSeen, true);
    setOnboarded(true);
  }, []);

  useJourneyMonitor(null);

  if (app.booting || onboarded === null) {
    return (
      <View style={styles.boot}>
        <Text style={typography.mono}>HERIZON</Text>
      </View>
    );
  }

  return (
    <AppNavigator
      signedIn={Boolean(app.session)}
      onboarded={onboarded}
      onOnboarded={markOnboarded}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
