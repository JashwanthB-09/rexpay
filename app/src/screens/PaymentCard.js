import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, levelColor, statusLabel, formatCountdown } from '../theme';

export default function PaymentCard({ p, now, actions = [] }) {
  const lc = levelColor[p.level];
  const holding = p.status === 'HELD_AWAITING_GUARDIAN';
  const remaining = holding && p.releaseAt ? p.releaseAt - now : null;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.payee}>{p.payee}</Text>
        <Text style={styles.amount}>₹{p.amount}</Text>
      </View>
      <View style={styles.row}>
        <Text style={[styles.badge, { color: lc.fg, backgroundColor: lc.bg }]}>{p.level} RISK · {p.score}</Text>
        <Text style={styles.status}>{statusLabel[p.status]}</Text>
      </View>
      {p.reasons.map((r) => (
        <Text key={r} style={styles.reason}>• {r}</Text>
      ))}
      {holding && (
        <Text style={styles.hold}>
          Hold timer: {formatCountdown(remaining)} · Guardian {p.guardianApproved ? 'approved' : 'not yet approved'}
        </Text>
      )}
      {actions.length > 0 && (
        <View style={styles.actions}>
          {actions.map((a) => (
            <TouchableOpacity key={a.label} style={[styles.btn, { backgroundColor: a.color }]} onPress={a.onPress}>
              <Text style={styles.btnText}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  payee: { fontSize: 20, fontWeight: '700', color: colors.text },
  amount: { fontSize: 20, fontWeight: '800', color: colors.text },
  badge: { fontSize: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  status: { fontSize: 14, color: colors.muted, flexShrink: 1, textAlign: 'right', marginLeft: 8 },
  reason: { fontSize: 15, color: colors.text, marginTop: 2 },
  hold: { fontSize: 16, fontWeight: '700', color: colors.warn, marginTop: 8 },
  actions: { flexDirection: 'row', marginTop: 12, gap: 10 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
