import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Panel, MenuList, TitleBar } from '../src/ui';
import { C } from '../src/theme';

// 10.05 Notifications.
export default function Notifications() {
  const router = useRouter();
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title="Notifications" onClose={() => router.back()} />
      <Panel><MenuList items={[['Friend Request', () => router.push('/requests')], ['Event Reminder', () => router.push('/reminders')]]} /></Panel>
    </View></Screen>
  );
}
