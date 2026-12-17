import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { supabase } from '../lib/supabase';
import { Page, Field, Button, s, C, isEmail } from '../ui';

export default function AuthScreen({ route, navigation }) {
  const isRegister = route.name === 'Register';
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setF({ ...f, [key]: value });

  async function submit() {
    const e = {};
    if (isRegister && !f.name.trim()) e.name = 'Enter your full name.';
    if (!isEmail(f.email)) e.email = 'Enter a valid email address.';
    if (!f.password) e.password = 'Enter your password.';
    else if (isRegister && f.password.length < 6) e.password = 'Use at least 6 characters.';
    if (isRegister && (!f.confirm || f.confirm !== f.password)) e.confirm = 'Passwords must match.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    const email = f.email.trim();
    const { data, error } = isRegister
      ? await supabase.auth.signUp({ email, password: f.password, options: { data: { full_name: f.name.trim() } } })
      : await supabase.auth.signInWithPassword({ email, password: f.password });
    setBusy(false);
    if (error) return Alert.alert(isRegister ? 'Registration failed' : 'Login failed', error.message);
    if (isRegister && !data.session) {
      Alert.alert('Check your email', 'Confirm your account, then log in.');
      navigation.goBack();
    }
  }

  return (
    <Page>
      <Text style={[s.head, { color: C.blue, fontSize: 28, marginTop: 50 }]}>Event Registration</Text>
      <Text style={s.text}>{isRegister ? 'Create your account.' : 'Log in to manage your events.'}</Text>
      {isRegister && <Field label="Full name" value={f.name} onChangeText={set('name')} error={errors.name} />}
      <Field label="Email" value={f.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password" value={f.password} onChangeText={set('password')} error={errors.password} secureTextEntry />
      {isRegister && <Field label="Confirm password" value={f.confirm} onChangeText={set('confirm')} error={errors.confirm} secureTextEntry />}
      <Button title={isRegister ? 'Create account' : 'Log in'} onPress={submit} busy={busy} />
      <Button title={isRegister ? 'Back to login' : 'Create an account'} color={C.navy}
        onPress={() => (isRegister ? navigation.goBack() : navigation.navigate('Register'))} />
    </Page>
  );
}
