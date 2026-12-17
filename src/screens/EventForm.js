import { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { supabase } from '../lib/supabase';
import { Page, Loading, Field, Button, Chips, today, s } from '../ui';

const FIELDS = [
  ['event_name', 'Event name'], ['description', 'Description'], ['venue', 'Venue'],
  ['event_date', 'Event date (YYYY-MM-DD)'], ['start_time', 'Start time (24-hour HH:MM)'],
  ['end_time', 'End time (24-hour HH:MM)'], ['maximum_slots', 'Maximum slots'],
];
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const validTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Used by both Add Event and Edit Event
export default function EventForm({ route, navigation }) {
  const id = route.params?.id;
  const [f, setF] = useState(id ? null : { event_name: '', description: '', venue: '', event_date: today(), start_time: '09:00', end_time: '17:00', maximum_slots: '50', status: 'Open' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from('events').select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) { Alert.alert('Could not load event', error.message); return navigation.goBack(); }
      setF({ ...data, start_time: data.start_time.slice(0, 5), end_time: data.end_time.slice(0, 5), maximum_slots: String(data.maximum_slots) });
    });
  }, []);
  if (!f) return <Loading />;

  async function save() {
    const e = {};
    FIELDS.forEach(([k]) => { if (!f[k].trim()) e[k] = 'This field is required.'; });
    if (!validDate(f.event_date)) e.event_date = 'Enter a real date, like 2027-01-31.';
    if (!validTime(f.start_time)) e.start_time = 'Use HH:MM, like 09:00.';
    if (!validTime(f.end_time)) e.end_time = 'Use HH:MM, like 17:00.';
    else if (f.end_time <= f.start_time) e.end_time = 'End time must be after start time.';
    const slots = Number(f.maximum_slots);
    if (!Number.isInteger(slots) || slots < 1) e.maximum_slots = 'Enter a whole number above 0.';
    else if (slots < (f.registered_count || 0)) e.maximum_slots = `${f.registered_count} people are already registered.`;
    setErrors(e);
    if (Object.keys(e).length) return;

    const row = { status: f.status };
    FIELDS.forEach(([k]) => { row[k] = f[k].trim(); });
    row.maximum_slots = slots;
    setBusy(true);
    const { error } = id
      ? await supabase.from('events').update(row).eq('id', id)
      : await supabase.from('events').insert(row);
    setBusy(false);
    if (error) return Alert.alert('Save failed', error.message);
    Alert.alert('Saved', id ? 'Event updated.' : 'Event created.');
    navigation.goBack();
  }

  return (
    <Page>
      {FIELDS.map(([k, label]) => (
        <Field key={k} label={label} value={f[k]} error={errors[k]} multiline={k === 'description'}
          keyboardType={k === 'maximum_slots' ? 'number-pad' : 'default'} onChangeText={(v) => setF({ ...f, [k]: v })} />
      ))}
      <Text style={s.label}>Event status</Text>
      <Chips options={['Open', 'Closed', 'Cancelled', 'Completed']} value={f.status} onChange={(status) => setF({ ...f, status })} />
      <Button title="Save event" onPress={save} busy={busy} />
    </Page>
  );
}
