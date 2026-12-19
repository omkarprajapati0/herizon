import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Card, Screen, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { dataService } from '../services/dataService';
import * as authService from '../services/authService';
import { capabilities } from '../constants/config';
import { isEmail, isPassword, isPhone } from '../utils/validators';

// Registration collects the passenger identity plus the first emergency
// contact so every account leaves the gate with a guardian attached.
export default function Register() {
  const navigation = useNavigation();
  const { signUp } = useApp();
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', password: '',
    contactName: '', contactPhone: '', relationship: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(null);
    if (!form.fullName.trim()) return setError('Full name is required.');
    if (!isEmail(form.email)) return setError('Enter a valid email address.');
    if (!isPhone(form.phone)) return setError('Phone must be 7-15 digits (optional leading +).');
    if (!isPassword(form.password)) return setError('Password must be at least 8 characters.');
    if (!form.contactName.trim()) return setError('Add at least one emergency contact.');
    if (!isPhone(form.contactPhone)) return setError('Emergency contact phone looks invalid.');
    setBusy(true);
    try {
      const res = await signUp({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      if (res.needsEmailVerification) {
        setNeedsVerification(true);
        setBusy(false);
        return;
      }
      const sess = await authService.currentSession();
      await dataService.createContact(sess, {
        contactName: form.contactName.trim(),
        phone: form.contactPhone.trim(),
        relationship: form.relationship.trim() || 'Friend',
        isPrimary: true,
      });
    } catch (e) {
      setError(e.message || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  if (needsVerification) {
    return (
      <Screen>
        <Card title="Verify your email">
          <Text style={styles.body}>
            We sent a verification link to {form.email}. Confirm it, then sign in
            to continue into HERIZON.
          </Text>
          <AppButton title="Back to sign in" onPress={() => navigation.replace('Login')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <Card title="Your details">
        <TextField label="Full name" icon="person" value={form.fullName} onChangeText={set('fullName')} placeholder="Ananya Rao" autoCapitalize="words" />
        <TextField label="Email" icon="mail" value={form.email} onChangeText={set('email')} keyboardType="email-address" placeholder="you@example.com" />
        <TextField label="Phone" icon="call" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+919876543210" />
        <TextField label="Password" icon="lock-closed" value={form.password} onChangeText={set('password')} secure placeholder="At least 8 characters" />
      </Card>
      <Card title="Emergency contact">
        <TextField label="Contact name" icon="heart" value={form.contactName} onChangeText={set('contactName')} placeholder="Sister, parent, friend" autoCapitalize="words" />
        <TextField label="Contact phone" icon="call" value={form.contactPhone} onChangeText={set('contactPhone')} keyboardType="phone-pad" placeholder="+919876543210" />
        <TextField label="Relationship" icon="people" value={form.relationship} onChangeText={set('relationship')} placeholder="Sister" autoCapitalize="words" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton title="Create account" onPress={submit} loading={busy} />
        {capabilities.demo && (
          <Text style={styles.demo}>
            Demo mode: the account is created locally and labelled as demo data.
          </Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  body: { ...typography.body, marginBottom: 16 },
  demo: { color: '#5A645D', fontSize: 11, marginTop: 12 },
});
