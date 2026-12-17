import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { Page, Loading, EventCard, Field, Button, Chips, useLoad, isOpen, regStatus, slotsLeft, when, s, C } from '../ui';

export function EventList({ navigation, userId }) {
  const [events, reload] = useLoad(() => supabase.from('events').select('*').order('event_date'));
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  if (!events) return <Loading failed={events === false} retry={reload} />;

  const q = search.trim().toLowerCase();
  const shown = events.filter((e) =>
    `${e.event_name} ${e.venue}`.toLowerCase().includes(q) &&
    (filter === 'All' || (filter === 'Mine' ? e.user_id === userId : filter === 'Open' ? isOpen(e) : e.status === 'Completed')));

  return (
    <Page refresh={reload}>
      <Button title="+ Add event" onPress={() => navigation.navigate('AddEvent')} />
      <Field label="Search" placeholder="Event name or venue" value={search} onChangeText={setSearch} />
      <Chips options={['All', 'Open', 'Completed', 'Mine']} value={filter} onChange={setFilter} />
      {!shown.length && <Text style={s.text}>No events found.</Text>}
      {shown.map((e) => <EventCard key={e.id} event={e} onPress={() => navigation.navigate('EventDetails', { id: e.id })} />)}
    </Page>
  );
}

export function EventDetails({ route, navigation, userId }) {
  const { id } = route.params;
  const [e, reload] = useLoad(() => supabase.from('events').select('*').eq('id', id).single());
  const [busy, setBusy] = useState(false);
  if (!e) return <Loading failed={e === false} retry={reload} />;
  const owner = e.user_id === userId;

  async function remove() {
    setBusy(true);
    const { error } = await supabase.from('events').delete().eq('id', id);
    setBusy(false);
    if (error) return Alert.alert('Delete failed', error.message);
    Alert.alert('Deleted', 'The event was deleted.');
    navigation.goBack();
  }
  const confirmDelete = () => Alert.alert('Delete this event?', 'Its participants and attendance records will also be deleted.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }]);

  return (
    <Page refresh={reload}>
      <View style={s.card}>
        <Text style={s.head}>{e.event_name}</Text>
        <Text style={s.text}>{e.description}</Text>
        <Text style={s.text}>📅 {when(e)}</Text>
        <Text style={s.text}>📍 {e.venue}</Text>
        <Text style={s.text}>Event status: {e.status}</Text>
        <Text style={s.title}>{slotsLeft(e)} slots left ({e.registered_count} of {e.maximum_slots} registered)</Text>
      </View>
      <Button title={isOpen(e) ? 'Register participant' : `Registration unavailable: ${regStatus(e)}`} disabled={!isOpen(e)}
        onPress={() => navigation.navigate('RegisterParticipant', { id })} />
      <Button title={owner ? 'Participant list' : 'My registrations'} color={C.navy} onPress={() => navigation.navigate('Participants', { id })} />
      {owner && <>
        <Button title="Manage attendance" color={C.green} onPress={() => navigation.navigate('Attendance', { id })} />
        <Button title="Edit event" onPress={() => navigation.navigate('EditEvent', { id })} />
        <Button title="Delete event" color={C.red} busy={busy} onPress={confirmDelete} />
      </>}
    </Page>
  );
}
