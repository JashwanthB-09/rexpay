import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, Alert, Switch } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import HomeScreen from './src/screens/HomeScreen';
import SendScreen from './src/screens/SendScreen';
import GuardianScreen from './src/screens/GuardianScreen';
import {
  createPayment, confirmPayment, approvePayment, rejectPayment, tickPayment, panicAll,
} from './src/lib/engine';
import { colors } from './src/theme';

const TABS = ['Home', 'Send', 'Guardian'];

export default function App() {
  const [tab, setTab] = useState('Home');
  const [payments, setPayments] = useState([]);
  const [locked, setLocked] = useState(false);
  const [screenShare, setScreenShare] = useState(false); // simulated remote-access detection
  const [now, setNow] = useState(Date.now());

  // Tick every second: updates countdowns and releases approved, expired holds.
  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      setPayments((list) => list.map((p) => tickPayment(p, n)));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const update = (id, fn) => setPayments((list) => list.map((p) => (p.id === id ? fn(p) : p)));

  const submit = (input) => {
    const rec = createPayment({ ...input, screenShare }, locked);
    setPayments((list) => [rec, ...list]);
    return rec;
  };

  const panic = () => {
    const { list, cancelled } = panicAll(payments);
    setPayments(list);
    setLocked(true);
    Alert.alert('Panic mode on', `${cancelled} pending payment(s) cancelled. Outgoing payments are locked and your guardian has been notified.`);
  };

  const unlock = () => setLocked(false);

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>rexPay</Text>
        <TouchableOpacity style={styles.panic} onPress={panic} accessibilityLabel="Panic button">
          <Text style={styles.panicText}>PANIC</Text>
        </TouchableOpacity>
      </View>

      {locked && (
        <TouchableOpacity style={styles.lockBanner} onPress={unlock}>
          <Text style={styles.lockText}>Payments locked. Tap to unlock (guardian should confirm).</Text>
        </TouchableOpacity>
      )}

      <View style={styles.simRow}>
        <Text style={styles.simLabel}>Simulate screen sharing</Text>
        <Switch value={screenShare} onValueChange={setScreenShare} />
      </View>

      <View style={styles.body}>
        {tab === 'Home' && <HomeScreen payments={payments} now={now} onConfirm={(id) => update(id, confirmPayment)} onCancel={(id) => update(id, rejectPayment)} />}
        {tab === 'Send' && <SendScreen onSubmit={submit} screenShare={screenShare} locked={locked} goHome={() => setTab('Home')} />}
        {tab === 'Guardian' && <GuardianScreen payments={payments} now={now} onApprove={(id) => update(id, approvePayment)} onReject={(id) => update(id, rejectPayment)} />}
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity key={t} style={styles.tab} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { fontSize: 26, fontWeight: '800', color: colors.primary },
  panic: { backgroundColor: colors.danger, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24 },
  panicText: { color: '#fff', fontWeight: '800', letterSpacing: 1 },
  lockBanner: { backgroundColor: colors.dangerBg, padding: 12, marginHorizontal: 16, borderRadius: 10 },
  lockText: { color: colors.danger, fontWeight: '600', fontSize: 15 },
  simRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  simLabel: { fontSize: 15, color: colors.muted },
  body: { flex: 1, paddingHorizontal: 16 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  tabText: { fontSize: 17, color: colors.muted },
  tabActive: { color: colors.primary, fontWeight: '800' },
});
