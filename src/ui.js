import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export const C = { blue: '#1554C0', navy: '#0B2559', bg: '#F3F7FD', white: '#FFFFFF', gray: '#5B6B86', line: '#D5E0F2', red: '#C62828', green: '#1B7F4B' };

export const s = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: C.white, borderRadius: 14, padding: 14, gap: 4, borderWidth: 1, borderColor: C.line },
  title: { fontSize: 17, fontWeight: '700', color: C.navy },
  head: { fontSize: 20, fontWeight: '800', color: C.navy, marginTop: 6 },
  text: { fontSize: 14, color: C.gray },
  label: { fontSize: 14, fontWeight: '600', color: C.navy, marginBottom: 4 },
  input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 15, color: C.navy },
  btn: { borderRadius: 10, padding: 14, alignItems: 'center' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  error: { color: C.red, fontSize: 13, marginTop: 3 },
});

export const Page = ({ children, refresh }) => (
  <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"
    refreshControl={refresh && <RefreshControl refreshing={false} onRefresh={refresh} />}>{children}</ScrollView>
);

export const Button = ({ title, onPress, color = C.blue, busy, disabled }) => (
  <TouchableOpacity style={[s.btn, { backgroundColor: color, opacity: disabled || busy ? 0.5 : 1 }]} onPress={onPress} disabled={disabled || busy}>
    {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700' }}>{title}</Text>}
  </TouchableOpacity>
);

export const Field = ({ label, error, ...props }) => (
  <View>
    <Text style={s.label}>{label}</Text>
    <TextInput style={[s.input, error && { borderColor: C.red }]} placeholderTextColor="#9AA8C0" {...props} />
    {!!error && <Text style={s.error}>{error}</Text>}
  </View>
);

export const Chips = ({ options, value, onChange }) => (
  <View style={s.row}>
    {options.map((o) => (
      <TouchableOpacity key={o} onPress={() => onChange(o)}
        style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.blue, backgroundColor: value === o ? C.blue : C.white }}>
        <Text style={{ color: value === o ? C.white : C.blue, fontWeight: '600' }}>{o}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const slotsLeft = (e) => e.maximum_slots - e.registered_count;
export const isOpen = (e) => e.status === 'Open' && e.event_date >= today() && slotsLeft(e) > 0;
export const regStatus = (e) => (isOpen(e) ? 'Open' : e.status !== 'Open' ? e.status : e.event_date < today() ? 'Ended' : 'Full');
export const when = (e) => `${e.event_date}, ${e.start_time.slice(0, 5)} to ${e.end_time.slice(0, 5)}`;

export const EventCard = ({ event, onPress }) => (
  <TouchableOpacity style={s.card} onPress={onPress}>
    <Text style={s.title}>{event.event_name}</Text>
    <Text style={s.text}>📅 {when(event)}</Text>
    <Text style={s.text}>📍 {event.venue}</Text>
    <Text style={{ fontWeight: '700', color: isOpen(event) ? C.green : C.red }}>
      Registration: {regStatus(event)} ({slotsLeft(event)} of {event.maximum_slots} slots left)
    </Text>
  </TouchableOpacity>
);

// Reloads data every time a screen is opened
export function useLoad(query) {
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    const { data, error } = await query();
    if (error) Alert.alert('Could not load data', error.message);
    setData(data ?? false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return [data, load];
}

export const Loading = ({ failed, retry }) => (
  <Page>{failed ? <Button title="Try again" onPress={retry} /> : <ActivityIndicator size="large" color={C.blue} />}</Page>
);
