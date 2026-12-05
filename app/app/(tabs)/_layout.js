import React from 'react';
import { View, Pressable } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import M from '../../src/FlamesIcon';
import { Logo, T } from '../../src/ui';
import { useLayout } from '../../src/layout';
import { C } from '../../src/theme';

// [icon, label, Feather?]
const TABS = { experience: ['fire', 'Experience'], index: ['table-furniture', 'Home'], pods: ['message-circle', 'Pods', true], flames: ['auto-fix', 'Your Flames'] };
const Icon = ({ name, feather, size, color }) => feather ? <Feather name={name} size={size - 2} color={color} /> : <M name={name} size={size} color={color} />;

// Desktop: a left sidebar with logo, labelled tabs and Settings, instead of the bottom bar.
function Sidebar({ state, navigation }) {
  const router = useRouter();
  const Item = ({ icon: ic, label, active, onPress, feather }) => (
    <Pressable onPress={onPress} style={({ hovered }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10,
      backgroundColor: active ? C.s2 : hovered ? C.s1 : 'transparent' })}>
      <Icon name={ic} feather={feather} size={24} color={active ? C.t1 : C.t3} />
      <T size={15} med color={active ? C.t1 : C.t2}>{label}</T>
    </Pressable>);
  return (
    <View style={{ width: 248, backgroundColor: C.bg, borderRightWidth: 1, borderRightColor: C.line, paddingVertical: 32, paddingHorizontal: 18, gap: 8 }}>
      <View style={{ alignItems: 'flex-start', paddingHorizontal: 8, marginBottom: 28 }}><Logo size={40} mark={false} /></View>
      {state.routes.map((r, i) => {
        const [ic, label, feather] = TABS[r.name] || ['circle', r.name, true];
        return <Item key={r.key} icon={ic} feather={feather} label={label} active={state.index === i} onPress={() => navigation.navigate(r.name)} />;
      })}
      <View style={{ flex: 1 }} />
      <Item feather icon="bell" label="Notifications" onPress={() => router.push('/notifications')} />
      <Item feather icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}

export default function TabsLayout() {
  const { desktop } = useLayout();
  const tab = name => ({ title: TABS[name][1], tabBarIcon: ({ color, size }) => <Icon name={TABS[name][0]} feather={TABS[name][2]} size={size + 2} color={color} /> });
  return (
    <Tabs
      tabBar={desktop ? props => <Sidebar {...props} /> : undefined}
      screenOptions={{ headerShown: false, tabBarActiveTintColor: C.t1, tabBarInactiveTintColor: C.t3,
        tabBarLabelStyle: { fontFamily: 'InstrumentSans_600SemiBold', fontSize: 12 },
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarStyle: { backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line, height: 68, paddingTop: 6 }, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="experience" options={tab('experience')} />
      <Tabs.Screen name="index" options={tab('index')} />
      <Tabs.Screen name="pods" options={tab('pods')} />
      <Tabs.Screen name="flames" options={tab('flames')} />
    </Tabs>
  );
}
