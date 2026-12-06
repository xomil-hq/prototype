import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Panel, MenuList, TitleBar } from '../src/ui';
import { C } from '../src/theme';

// 10.05 Notifications.
export default function Notifications() {
  const router = useRouter();
  return (
    <Screen bg={C.bg}><View style={{ gap: 18 }}>
      <TitleBar title="Notifications" onClose={() => router.back()} />
      <Panel><MenuList items={[['Table Invites', () => router.push('/table-invites')], ['Friend Request', () => router.push('/requests')], ['Event Reminder', () => router.push('/reminders')]]} /></Panel>
    </View></Screen>
  );
}
