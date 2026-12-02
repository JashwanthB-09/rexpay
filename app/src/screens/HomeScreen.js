import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import PaymentCard from './PaymentCard';
import { colors } from '../theme';

export default function HomeScreen({ payments, now, onConfirm, onCancel }) {
  return (
    <ScrollView>
      <Text style={styles.h}>Recent payments</Text>
      {payments.length === 0 && <Text style={styles.empty}>No payments yet. Go to Send to try one.</Text>}
      {payments.map((p) => {
        const actions = [];
        if (p.status === 'NEEDS_CONFIRMATION') {
          actions.push({ label: 'Yes, pay', color: colors.ok, onPress: () => onConfirm(p.id) });
          actions.push({ label: 'Cancel', color: colors.muted, onPress: () => onCancel(p.id) });
        } else if (p.status === 'HELD_AWAITING_GUARDIAN') {
          actions.push({ label: 'Cancel payment', color: colors.danger, onPress: () => onCancel(p.id) });
        }
        return <PaymentCard key={p.id} p={p} now={now} actions={actions} />;
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 12 },
  empty: { fontSize: 17, color: colors.muted },
});
