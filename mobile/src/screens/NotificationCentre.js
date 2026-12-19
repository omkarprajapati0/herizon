import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, Screen, SectionHeader } from '../components';
import { colors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { formatTimestamp } from '../utils/format';
import { capabilities } from '../constants/config';
import { pendingOps } from '../services/offlineQueue';

const STATUS_TONE = {
  sent: colors.accent,
  simulated: colors.warn,
  failed: colors.danger,
  pending: colors.textSecondary,
};

// Notification centre: guardian dispatch audit trail with true delivery status
// per channel, plus the pending offline queue state.
export default function NotificationCentre() {
  const { notifications, isOnline, refreshHistories } = useApp();
  const [queue, setQueue] = React.useState([]);

  useEffect(() => {
    refreshHistories();
    pendingOps().then(setQueue);
  }, []);

  return (
    <Screen>
      <SectionHeader title={isOnline ? 'Connectivity: online' : 'Connectivity: offline'} />
      <Card>
        <Text style={isOnline ? styles.online : styles.offline}>
          {isOnline
            ? 'Monitoring updates are syncing normally.'
            : 'Monitoring events are queued locally and will sync when connectivity returns.'}
        </Text>
      </Card>

      <SectionHeader title="Pending sync queue" />
      <Card>
        {queue.length ? (
          queue.map((op) => (
            <View key={op.id} style={styles.queueRow}>
              <Text style={styles.queueKind}>{op.kind}</Text>
              <Text style={styles.queueTime}>queued {formatTimestamp(op.queuedAt)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.none}>Queue is empty — nothing waiting to sync.</Text>
        )}
      </Card>

      <SectionHeader title="Notification log" />
      {notifications.length ? (
        notifications.map((n) => (
          <Card key={n.id}>
            <View style={styles.row}>
              <Text style={styles.type}>{(n.notification_type || '').replace(/_/g, ' ').toUpperCase()}</Text>
              <Text style={[styles.status, { color: STATUS_TONE[n.delivery_status] || colors.textSecondary }]}>
                {n.delivery_status?.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.meta}>
              to {n.recipient} · {n.channel} · {formatTimestamp(n.created_at)}
            </Text>
            {n.provider_response ? (
              <Text style={styles.response} numberOfLines={3}>{n.provider_response}</Text>
            ) : null}
          </Card>
        ))
      ) : (
        <Card>
          <EmptyState icon="notifications" title="No notifications yet" body="Journey-start alerts, verifications and emergency dispatch records appear here with their real delivery status." />
        </Card>
      )}

      {!capabilities.backend && (
        <Text style={styles.note}>
          Backend not configured: channel statuses here are recorded from the
          local audit trail. Configure FCM/SMS on the backend for real dispatch.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  online: { color: colors.accent, fontSize: 13 },
  offline: { color: colors.warn, fontSize: 13 },
  queueRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  queueKind: { color: colors.text, fontSize: 12, fontWeight: '700' },
  queueTime: { color: colors.textSecondary, fontSize: 11 },
  none: { color: colors.textSecondary, fontSize: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  type: { color: colors.text, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  status: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  meta: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  response: { color: '#5A645D', fontSize: 10, marginTop: 6 },
  note: { color: '#5A645D', fontSize: 11, marginTop: 8, lineHeight: 15 },
});
