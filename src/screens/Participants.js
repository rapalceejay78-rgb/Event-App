import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { Page, Loading, Field, Button, useLoad, isEmail, s, C } from '../ui';

const getEvent = (id) => supabase.from('events').select('*, participants(*, attendance(*))').eq('id', id)
  .order('full_name', { referencedTable: 'participants' }).single();
const statusOf = (p) => [].concat(p.attendance)[0]?.attendance_status;
const matches = (p, q) => `${p.full_name} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase());

export function RegisterParticipant({ route, navigation }) {
  const { id } = route.params;
  const [event, reload] = useLoad(() => supabase.from('events').select('*').eq('id', id).single());
  const [f, setF] = useState({ full_name: '', email: '', contact_number: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (!event) return <Loading failed={event === false} retry={reload} />;

  async function submit() {
    const e = {};
    if (!f.full_name.trim()) e.full_name = 'Enter the full name.';
    if (!isEmail(f.email)) e.email = 'Enter a valid email address.';
    if (!/^\+?[\d\s-]{7,15}$/.test(f.contact_number.trim())) e.contact_number = 'Enter 7 to 15 digits.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const { error } = await supabase.from('participants').insert({
      event_id: id, full_name: f.full_name.trim(), email: f.email.trim().toLowerCase(), contact_number: f.contact_number.trim(),
    });
    setBusy(false);
    if (error) {
      reload();
      return Alert.alert('Not registered', error.code === '23505' ? 'This email is already registered for this event.' : error.message);
    }
    Alert.alert('Registered', 'The participant was added.');
    navigation.goBack();
  }
  const field = (k, label, extra) => <Field label={label} value={f[k]} error={errors[k]} onChangeText={(v) => setF({ ...f, [k]: v })} {...extra} />;

  return (
    <Page>
      <View style={s.card}>
        <Text style={s.text}>Selected event</Text>
        <Text style={s.title}>{event.event_name}</Text>
        <Text style={s.text}>{event.maximum_slots - event.registered_count} slots left</Text>
      </View>
      {field('full_name', 'Full name')}
      {field('email', 'Email address', { autoCapitalize: 'none', keyboardType: 'email-address' })}
      {field('contact_number', 'Contact number', { keyboardType: 'phone-pad' })}
      <Button title="Register participant" onPress={submit} busy={busy} />
    </Page>
  );
}

export function ParticipantList({ route }) {
  const [e, reload] = useLoad(() => getEvent(route.params.id));
  const [search, setSearch] = useState('');
  if (!e) return <Loading failed={e === false} retry={reload} />;
  const shown = e.participants.filter((p) => matches(p, search));
  return (
    <Page refresh={reload}>
      <Text style={s.head}>{e.event_name}</Text>
      <Field label="Search" placeholder="Name or email" value={search} onChangeText={setSearch} />
      {!shown.length && <Text style={s.text}>No participants found.</Text>}
      {shown.map((p) => (
        <View key={p.id} style={s.card}>
          <Text style={s.title}>{p.full_name}</Text>
          <Text style={s.text}>{p.email}</Text>
          <Text style={s.text}>{p.contact_number}</Text>
          <Text style={s.text}>Registered {new Date(p.registration_date).toLocaleDateString()}. Attendance: {statusOf(p) || 'Not marked'}</Text>
        </View>
      ))}
    </Page>
  );
}

export function Attendance({ route, userId }) {
  const { id } = route.params;
  const [e, reload] = useLoad(() => getEvent(id));
  const [saving, setSaving] = useState(null);
  const [search, setSearch] = useState('');
  if (!e) return <Loading failed={e === false} retry={reload} />;
  if (e.user_id !== userId) return <Page><Text style={s.text}>Only the organizer can manage attendance.</Text></Page>;

  async function mark(p, attendance_status) {
    setSaving(p.id + attendance_status);
    const { error } = await supabase.from('attendance').upsert(
      { event_id: id, participant_id: p.id, attendance_status, marked_at: new Date().toISOString() },
      { onConflict: 'participant_id' });
    if (error) Alert.alert('Not saved', error.message);
    await reload();
    setSaving(null);
  }
  const count = (status) => e.participants.filter((p) => statusOf(p) === status).length;

  return (
    <Page refresh={reload}>
      <View style={s.card}>
        <Text style={s.title}>{e.event_name}</Text>
        <Text style={s.text}>Registered: {e.participants.length}</Text>
        <Text style={s.text}>Present (actual attendees): {count('Present')}</Text>
        <Text style={s.text}>Absent: {count('Absent')}</Text>
      </View>
      <Field label="Search" placeholder="Name or email" value={search} onChangeText={setSearch} />
      {!e.participants.length && <Text style={s.text}>No one has registered yet.</Text>}
      {e.participants.filter((p) => matches(p, search)).map((p) => (
        <View key={p.id} style={[s.card, { gap: 8 }]}>
          <Text style={s.title}>{p.full_name}</Text>
          <Text style={s.text}>Status: {statusOf(p) || 'Not marked'}</Text>
          <View style={s.row}>
            {['Present', 'Absent'].map((st) => (
              <View key={st} style={{ flex: 1 }}>
                <Button title={st} busy={saving === p.id + st} disabled={!!saving} onPress={() => mark(p, st)}
                  color={statusOf(p) === st ? (st === 'Present' ? C.green : C.red) : C.gray} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </Page>
  );
}
