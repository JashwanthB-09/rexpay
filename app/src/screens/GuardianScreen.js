import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import PaymentCard from './PaymentCard';
import { colors } from '../theme';

// Demo view of what the guardian sees on their own device.
export default function GuardianScreen({ payments, now, onApprove, onReject }) {
  const pending = payments.filter((p) => p.status === 'HELD_AWAITING_GUARDIAN' && !p.guardianApproved);
  const approved = payments.filter((p) => p.status === 'HELD_AWAITING_GUARDIAN' && p.guardianApproved);

  return (
    <ScrollView>
      <Text style={styles.h}>Guardian view</Text>
      <Text style={styles.sub}>Approval requests from the person you protect.</Text>

      {pending.length === 0 && approved.length === 0 && <Text style={styles.empty}>Nothing waiting for approval.</Text>}

      {pending.map((p) => (
        <PaymentCard
          key={p.id}
          p={p}
          now={now}
          actions={[
            { label: 'Approve', color: colors.ok, onPress: () => onApprove(p.id) },
            { label: 'Reject', color: colors.danger, onPress: () => onReject(p.id) },
          ]}
        />
      ))}

      {approved.length > 0 && <Text style={styles.h2}>Approved, waiting for hold to end</Text>}
      {approved.map((p) => <PaymentCard key={p.id} p={p} now={now} />)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 22, fontWeight: '800', color: colors.text },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginVertical: 10 },
  sub: { fontSize: 15, color: colors.muted, marginBottom: 12 },
  empty: { fontSize: 17, color: colors.muted },
});
