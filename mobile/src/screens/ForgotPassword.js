import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, Screen, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import * as authService from '../services/authService';
import { capabilities } from '../constants/config';
import { isEmail } from '../utils/validators';

export default function ForgotPassword() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const submit = async () => {
    setError(null);
    if (!isEmail(email)) return setError('Enter a valid email address.');
    setBusy(true);
    try {
      setResult(await authService.requestPasswordReset(email.trim()));
    } catch (e) {
      setError(e.message || 'Reset request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card title="Reset your password">
        <Text style={styles.body}>
          Enter the email registered with HERIZON. When Supabase authentication is
          configured we send a secure password reset link.
        </Text>
        <TextField label="Email" icon="mail" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="you@example.com" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {result && (
          <Text style={styles.result}>
            {result.sent
              ? 'Reset email sent. Check your inbox.'
              : result.reason || 'Password reset could not be sent with the current configuration.'}
          </Text>
        )}
        <AppButton title="Send reset link" onPress={submit} loading={busy} />
        <AppButton title="Back to sign in" variant="ghost" onPress={() => navigation.goBack()} style={{ marginTop: 10 }} />
        {!capabilities.supabase && (
          <Text style={styles.note}>
            Supabase is not configured, so no email can be dispatched from this build.
          </Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { ...typography.body, marginBottom: 14 },
  error: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  result: { color: colors.accent, fontSize: 13, marginBottom: 10 },
  note: { color: '#5A645D', fontSize: 11, marginTop: 12 },
});
