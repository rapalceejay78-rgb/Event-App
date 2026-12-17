import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from './src/lib/supabase';
import { C, Loading } from './src/ui';
import AuthScreen from './src/screens/AuthScreen';
import Dashboard from './src/screens/Dashboard';
import EventForm from './src/screens/EventForm';
import Profile from './src/screens/Profile';
import { EventList, EventDetails } from './src/screens/Events';
import { RegisterParticipant, ParticipantList, Attendance } from './src/screens/Participants';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const header = { headerStyle: { backgroundColor: C.blue }, headerTintColor: '#fff' };
const icons = { Dashboard: 'grid', Events: 'calendar', Profile: 'person' };

function Tabs({ userId }) {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      ...header, tabBarActiveTintColor: C.blue,
      tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name]} color={color} size={size} />,
    })}>
      <Tab.Screen name="Dashboard">{(p) => <Dashboard {...p} userId={userId} />}</Tab.Screen>
      <Tab.Screen name="Events">{(p) => <EventList {...p} userId={userId} />}</Tab.Screen>
      <Tab.Screen name="Profile">{(p) => <Profile {...p} userId={userId} />}</Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <Loading />;
  const userId = session?.user.id;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={header}>
          {!session ? <>
            <Stack.Screen name="Login" component={AuthScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={AuthScreen} />
          </> : <>
            <Stack.Screen name="Home" options={{ headerShown: false }}>{() => <Tabs userId={userId} />}</Stack.Screen>
            <Stack.Screen name="EventDetails" options={{ title: 'Event details' }}>{(p) => <EventDetails {...p} userId={userId} />}</Stack.Screen>
            <Stack.Screen name="AddEvent" component={EventForm} options={{ title: 'Add event' }} />
            <Stack.Screen name="EditEvent" component={EventForm} options={{ title: 'Edit event' }} />
            <Stack.Screen name="RegisterParticipant" component={RegisterParticipant} options={{ title: 'Register participant' }} />
            <Stack.Screen name="Participants" component={ParticipantList} />
            <Stack.Screen name="Attendance">{(p) => <Attendance {...p} userId={userId} />}</Stack.Screen>
          </>}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
