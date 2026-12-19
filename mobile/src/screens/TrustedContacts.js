import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AppButton, Card, ContactRow, EmptyState, Screen, SectionHeader, TextField } from '../components';
import { colors, typography } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { isPhone } from '../utils/validators';

// Guardian network management: add, edit, remove, set primary and send a test
// notification with its true delivery status.
export default function TrustedContacts() {
  const { contacts, addContact, editContact, removeContact, testContact } = useApp();
  const [form, setForm] = useState({ contactName: '', phone: '', relationship: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const add = async () => {
    setError(null);
    if (!form.contactName.trim()) return setError('Contact name is required.');
    if (!isPhone(form.phone)) return setError('Phone must be 7-15 digits (optional leading +).');
    setBusy(true);
    try {
      await addContact({
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
        relationship: form.relationship.trim() || 'Friend',
        isPrimary: contacts.length === 0,
      });
      setForm({ contactName: '', phone: '', relationship: '' });
    } catch (e) {
      setError(e.message || 'Could not save the contact.');
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = (contact) => {
    Alert.alert('Remove guardian', `Remove ${contact.contact_name} from your guardian network?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeContact(contact.id) },
    ]);
  };

  const rename = (contact) => {
    Alert.prompt?.(
      'Edit guardian',
      'Update the guardian name',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: (value) => value && editContact(contact.id, { contact_name: value.trim() }) },
      ],
      'plain-text',
      contact.contact_name,
    ) ?? Alert.alert('Edit guardian', 'Long-press workflows vary per platform; re-add the contact with updated details if needed.');
  };

  const runTest = async (contact) => {
    const results = await testContact(contact);
    Alert.alert(
      'Test notification',
      results.map((r) => `${r.contact}: ${r.status}`).join('\n') || 'No channel result available.',
    );
  };

  return (
    <Screen>
      <SectionHeader title="Guardian network" />
      {contacts.length ? (
        contacts.map((c) => (
          <ContactRow
            key={c.id}
            contact={c}
            onEdit={() => rename(c)}
            onRemove={() => confirmRemove(c)}
            onTest={() => runTest(c)}
            onPrimary={(value) => editContact(c.id, { is_primary: value })}
          />
        ))
      ) : (
        <Card>
          <EmptyState
            icon="people"
            title="No guardians yet"
            body="Guardians receive journey-start alerts and emergency location sharing when you need help."
          />
        </Card>
      )}

      <SectionHeader title="Add a guardian" />
      <Card>
        <TextField label="Contact name" icon="person" value={form.contactName} onChangeText={(v) => setForm((f) => ({ ...f, contactName: v }))} placeholder="Meera" autoCapitalize="words" />
        <TextField label="Phone" icon="call" value={form.phone} onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))} keyboardType="phone-pad" placeholder="+919876543210" />
        <TextField label="Relationship" icon="people" value={form.relationship} onChangeText={(v) => setForm((f) => ({ ...f, relationship: v }))} placeholder="Sister" autoCapitalize="words" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton title="Add guardian" onPress={add} loading={busy} />
        <Text style={styles.note}>
          Guardian links stay private: journey and incident snapshots are only
          reachable through unguessable per-journey share tokens.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  note: { color: '#5A645D', fontSize: 11, marginTop: 10, lineHeight: 15 },
});
