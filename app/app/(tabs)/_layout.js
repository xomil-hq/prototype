import React from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons as M } from '@expo/vector-icons';
import { C } from '../../src/theme';

const icon = name => ({ color, size }) => <M name={name} size={size + 4} color={color} />;
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarShowLabel: false, tabBarActiveTintColor: C.y300, tabBarInactiveTintColor: '#a8715f',
      tabBarStyle: { backgroundColor: C.maroon, borderTopWidth: 0, height: 64 }, sceneStyle: { backgroundColor: C.y300 } }}>
      <Tabs.Screen name="experience" options={{ tabBarIcon: icon('fire') }} />
      <Tabs.Screen name="index" options={{ tabBarIcon: icon('table-furniture') }} />
      <Tabs.Screen name="flames" options={{ tabBarIcon: icon('auto-fix') }} />
    </Tabs>
  );
}
