import React, { useState } from 'react';
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { colors } from '../theme';
import { KNOWN_PAYEES, FLAGGED_PAYEES, scorePayment } from '../lib/engine';

const SUGGESTIONS = [...KNOWN_PAYEES, 'Unknown Person', ...FLAGGED_PAYEES];

export default function SendScreen({ onSubmit, screenShare, locked, goHome }) {
  const [payee, setPayee] = useState('');
  const [amount, setAmount] = useState('');

  const send = () => {
    const amt = Number(amount);
    if (!payee.trim() || !amt || amt <= 0) {
      Alert.alert('Check details', 'Enter who you are paying and a valid amount.');
      return;
    }
    if (screenShare) {
      Alert.alert(
        'Screen sharing detected',
        'Someone may be watching or controlling your phone. Payments are risky right now. Stop sharing and ask your guardian before continuing.'
      );
    }
    const input = {
      payee: payee.trim(),
      amount: amt,
      hour: new Date().getHours(),
      userAvgAmount: 1000,
      paymentsLastHour: 0,
    };

    // Safety question for anything that is not obviously safe.
    const preview = scorePayment({ ...input, screenShare });
    if (preview.level === 'LOW') {
      finish(input);
      return;
    }
    Alert.alert(
      'Quick safety check',
      'Did someone call, message or pressure you to make this payment?',
      [
        { text: 'No, this is my decision', onPress: () => finish({ ...input, safetyAnswer: 'ok' }) },
        { text: 'Yes, someone asked me', style: 'destructive', onPress: () => finish({ ...input, safetyAnswer: 'told_to_pay' }) },
      ]
    );
  };

  const finish = (input) => {
    const rec = onSubmit(input);
    const msg = {
      COMPLETED: 'Payment sent.',
      NEEDS_CONFIRMATION: 'Please confirm this payment on the Home screen.',
      HELD_AWAITING_GUARDIAN: 'This payment is on hold. Your guardian must approve it and the timer must finish.',
      BLOCKED: 'This payment was blocked to protect you. Your guardian has been alerted.',
    }[rec.status];
    Alert.alert(rec.status === 'COMPLETED' ? 'Done' : 'Protected', msg);
    setPayee('');
    setAmount('');
    goHome();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <Text style={styles.h}>Send money</Text>
      {locked && <Text style={styles.locked}>Payments are locked. Unlock from the banner at the top.</Text>}

      <Text style={styles.label}>Pay to</Text>
      <TextInput style={styles.input} value={payee} onChangeText={setPayee} placeholder="Name" />
      <View style={styles.chips}>
        {SUGGESTIONS.map((s) => (
          <TouchableOpacity key={s} style={styles.chip} onPress={() => setPayee(s)}>
            <Text style={styles.chipText}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput style={styles.input} value={amount} onChangeText={setAmount} placeholder="0" keyboardType="numeric" />

      <TouchableOpacity style={styles.send} onPress={send}>
        <Text style={styles.sendText}>Send</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 12 },
  locked: { color: colors.danger, fontSize: 16, marginBottom: 10, fontWeight: '600' },
  label: { fontSize: 17, fontWeight: '600', color: colors.text, marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 14, fontSize: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: '#E8EEFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  chipText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  send: { backgroundColor: colors.primary, paddingVertical: 18, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  sendText: { color: '#fff', fontSize: 20, fontWeight: '800' },
});
