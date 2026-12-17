import { Alert, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { Page, Loading, Button, useLoad, s, C } from '../ui';

export default function Profile({ userId }) {
  const [user, reload] = useLoad(() => supabase.from('users').select('*').eq('id', userId).single());
  if (!user) return (
    <View style={{ flex: 1 }}>
      <Loading failed={user === false} retry={reload} />
      <Button title="Log out" color={C.red} onPress={logout} />
    </View>
  );

  async function logout() {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) Alert.alert('Logout failed', error.message);
  }

  return (
    <Page>
      <View style={s.card}>
        <Text style={s.head}>{user.full_name}</Text>
        <Text style={s.text}>{user.email}</Text>
        <Text style={s.text}>Member since {new Date(user.created_at).toLocaleDateString()}</Text>
      </View>
      <Button title="Log out" color={C.red} onPress={logout} />
    </Page>
  );
}
