import React from 'react';
import { View, Pressable } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import M from '../../src/FlamesIcon';
import { Logo, T } from '../../src/ui';
import { useLayout } from '../../src/layout';
import { C } from '../../src/theme';

const TABS = { experience: ['fire', 'Experience'], index: ['table-furniture', 'Home'], flames: ['auto-fix', 'Your Flames'] };
const icon = name => ({ color, size }) => <M name={name} size={size + 4} color={color} />;

// Desktop: a left sidebar with logo, labelled tabs and Settings, instead of the bottom bar.
function Sidebar({ state, navigation }) {
  const router = useRouter();
  const Item = ({ icon: ic, label, active, onPress, feather }) => (
    <Pressable onPress={onPress} style={({ hovered }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12,
      backgroundColor: active ? C.p700 : hovered ? 'rgba(117,48,51,0.5)' : 'transparent' })}>
      {feather ? <Feather name={ic} size={20} color={active ? C.y300 : '#c99a85'} /> : <M name={ic} size={24} color={active ? C.y300 : '#c99a85'} />}
      <T size={15} med color={active ? C.y300 : '#e7c6b5'}>{label}</T>
    </Pressable>);
  return (
    <View style={{ width: 248, backgroundColor: C.maroon, paddingVertical: 32, paddingHorizontal: 18, gap: 8 }}>
      <View style={{ alignItems: 'flex-start', paddingHorizontal: 8, marginBottom: 28 }}><Logo size={40} /></View>
      {state.routes.map((r, i) => {
        const [ic, label] = TABS[r.name] || ['circle', r.name];
        return <Item key={r.key} icon={ic} label={label} active={state.index === i} onPress={() => navigation.navigate(r.name)} />;
      })}
      <View style={{ flex: 1 }} />
      <Item feather icon="bell" label="Notifications" onPress={() => router.push('/notifications')} />
      <Item feather icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}

export default function TabsLayout() {
  const { desktop } = useLayout();
  return (
    <Tabs
      tabBar={desktop ? props => <Sidebar {...props} /> : undefined}
      screenOptions={{ headerShown: false, tabBarShowLabel: false, tabBarActiveTintColor: C.y300, tabBarInactiveTintColor: '#a8715f',
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarStyle: { backgroundColor: C.maroon, borderTopWidth: 0, height: 64 }, sceneStyle: { backgroundColor: C.y300 } }}>
      <Tabs.Screen name="experience" options={{ tabBarIcon: icon('fire') }} />
      <Tabs.Screen name="index" options={{ tabBarIcon: icon('table-furniture') }} />
      <Tabs.Screen name="flames" options={{ tabBarIcon: icon('auto-fix') }} />
    </Tabs>
  );
}
