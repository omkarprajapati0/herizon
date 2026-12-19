import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, HerizonLogo, Screen, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import { capabilities } from '../constants/config';
import { useApp } from '../context/AppContext';
import { isEmail, isPassword } from '../utils/validators';

export default function Login() {
  const navigation = useNavigation();
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setError(null);
    if (!isEmail(email)) return setError('Enter a valid email address.');
    if (!isPassword(password)) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(e.message || 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <HerizonLogo size={44} showTagline />
      </View>
      <Card title="Welcome back">
        <TextField label="Email" icon="mail" value={email} onChangeText={setEmail}
          keyboardType="email-address" placeholder="you@example.com" />
        <TextField label="Password" icon="lock-closed" value={password} onChangeText={setPassword}
          secure placeholder="••••••••" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton title="Sign in" onPress={submit} loading={busy} style={{ marginTop: 8 }} />
        <View style={styles.links}>
          <Text style={styles.link} onPress={() => navigation.navigate('ForgotPassword')}>
            Forgot password?
          </Text>
          <Text style={styles.linkDim}>·</Text>
          <Text style={styles.link} onPress={() => navigation.navigate('Register')}>
            Create account
          </Text>
        </View>
      </Card>
      {capabilities.demo && (
        <Card title="Demo mode">
          <Text style={styles.demoNote}>
            Credentials are not configured, so sign-in uses the labelled demo
            passenger (demo@herizon.app / herizon-demo). Every simulated event
            in this mode is visibly labelled as simulated.
          </Text>
          <AppButton
            title="Enter demo session"
            variant="secondary"
            onPress={() => { setEmail('demo@herizon.app'); setPassword('herizon-demo'); }}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 24, marginBottom: 28 },
  error: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  links: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 16 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  linkDim: { color: '#3B443D' },
  demoNote: { ...typography.body, marginBottom: 14 },
});
