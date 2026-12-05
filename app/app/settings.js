import React from 'react';
import { View, Platform } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, T, Btn, Panel, MenuList, TitleBar } from '../src/ui';
import { api, setToken } from '../src/api';
import { C, VARIANTS } from '../src/theme';
import { useDesign } from '../src/motion';

const ask = (title, msg, yes) => Platform.OS === 'web'
  ? window.confirm(msg) && yes()
  : Alert.alert(title, msg, [{ text: 'Cancel' }, { text: 'Yes', style: 'destructive', onPress: yes }]);

// 10.01 Settings.
export default function Settings() {
  const router = useRouter(), { id } = useDesign();
  const out = async () => { await setToken(null); router.dismissAll(); router.replace('/intro'); };
  const del = () => ask('Delete account', 'This permanently deletes your account, bookings and Flames. This cannot be undone.', async () => {
    try { await api('/me', { method: 'DELETE' }); await out(); } catch (e) { Alert.alert('Oops', e.message); }
  });
  return (
    <Screen bg={C.bg}><View style={{ gap: 18 }}>
      <TitleBar title="Settings" onClose={() => router.back()} />
      <Panel><MenuList items={[
        ['Profile', () => router.push('/profile')],
        ['Appearance', () => router.push('/appearance'), VARIANTS[id].label],
        ['Notifications', () => router.push('/notifications')],
        ['Help & Support', () => router.push('/help')],
        ['Legal', () => router.push('/legal')],
      ]} /></Panel>
      <Btn label="Log out" secondary onPress={() => ask('Log out', 'Log out of 6Flames?', out)} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1, height: 1, backgroundColor: C.s1 }} /><T size={11} color={C.t1}>or</T><View style={{ flex: 1, height: 1, backgroundColor: C.s1 }} /></View>
      <Btn label="Delete your account" secondary textColor={C.warn} onPress={del} />
    </View></Screen>
  );
}
