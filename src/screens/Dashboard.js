import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { Page, Loading, EventCard, useLoad, today, s, C } from '../ui';

export default function Dashboard({ navigation, userId }) {
  const [events, reload] = useLoad(() => supabase.from('events').select('*, participants(id, attendance(attendance_status))').order('event_date'));
  if (!events) return <Loading failed={events === false} retry={reload} />;

  const done = (e) => e.status === 'Completed';
  const upcoming = events.filter((e) => e.event_date >= today() && !done(e) && e.status !== 'Cancelled');
  const recent = [...events].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const mine = events.filter((e) => e.user_id === userId);
  const cards = [
    ['calendar', 'Total events', events.length],
    ['time', 'Upcoming events', upcoming.length],
    ['people', 'Total participants', events.reduce((n, e) => n + e.registered_count, 0)],
    ['checkmark-done', 'Completed events', events.filter(done).length],
  ];
  const open = (e) => navigation.navigate('EventDetails', { id: e.id });

  return (
    <Page refresh={reload}>
      <View style={s.row}>
        {cards.map(([icon, label, value]) => (
          <View key={label} style={[s.card, { width: '48%' }]}>
            <Ionicons name={icon} size={24} color={C.blue} />
            <Text style={[s.head, { fontSize: 28 }]}>{value}</Text>
            <Text style={s.text}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={s.head}>Upcoming schedule</Text>
      {!upcoming.length && <Text style={s.text}>No upcoming events. Add one in the Events tab.</Text>}
      {upcoming.slice(0, 5).map((e) => <EventCard key={e.id} event={e} onPress={() => open(e)} />)}
      <Text style={s.head}>Recently added</Text>
      {recent.map((e) => <EventCard key={e.id} event={e} onPress={() => open(e)} />)}
      <Text style={s.head}>Attendance for your events</Text>
      {!mine.length && <Text style={s.text}>You have not created any events yet.</Text>}
      {mine.map((e) => {
        const present = e.participants.filter((p) => [].concat(p.attendance)[0]?.attendance_status === 'Present').length;
        return (
          <View key={e.id} style={s.card}>
            <Text style={s.title}>{e.event_name}</Text>
            <Text style={s.text}>{present} present out of {e.registered_count} registered</Text>
          </View>
        );
      })}
    </Page>
  );
}
