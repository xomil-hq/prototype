import React from 'react';
import { View, Platform } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, T, Btn, Panel, MenuList, TitleBar } from '../src/ui';
import { api, setToken } from '../src/api';
import { C } from '../src/theme';

const ask = (title, msg, yes) => Platform.OS === 'web'
  ? window.confirm(msg) && yes()
  : Alert.alert(title, msg, [{ text: 'Cancel' }, { text: 'Yes', style: 'destructive', onPress: yes }]);

// 10.01 Settings.
export default function Settings() {
  const router = useRouter();
  const out = async () => { await setToken(null); router.dismissAll(); router.replace('/intro'); };
  const del = () => ask('Delete account', 'This permanently deletes your account, bookings and Flames. This cannot be undone.', async () => {
    try { await api('/me', { method: 'DELETE' }); await out(); } catch (e) { Alert.alert('Oops', e.message); }
  });
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title="Settings" onClose={() => router.back()} />
      <Panel><MenuList items={[
        ['Profile', () => router.push('/profile')],
        ['Notifications', () => router.push('/notifications')],
        ['Help & Support', () => router.push('/help')],
        ['Legal', () => router.push('/legal')],
      ]} /></Panel>
      <Btn label="Log out" textColor={C.y300} style={{ backgroundColor: C.maroon }} onPress={() => ask('Log out', 'Log out of 6Flames?', out)} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1, height: 1, backgroundColor: C.maroon }} /><T size={11} color={C.maroon}>or</T><View style={{ flex: 1, height: 1, backgroundColor: C.maroon }} /></View>
      <Btn label="Delete your account" light onPress={del} />
    </View></Screen>
  );
}
