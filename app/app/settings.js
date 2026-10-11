import React from 'react';
import { View, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Card } from '../src/ui';
import { setToken } from '../src/api';
import { C } from '../src/theme';

export default function Settings() {
  const router = useRouter();
  const logout = async () => { await setToken(null); router.dismissAll(); router.replace('/intro'); };
  return (
    <Screen bg={C.y300}><View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <H size={36} color={C.maroon}>Settings</H>
        <Pressable onPress={() => router.back()} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="x" size={16} color={C.y300} /></Pressable></View>
      <Card dark style={{ gap: 16 }}>{[['Profile', 'profile'], ['Notifications', 'notifications'], ['Help & Support', 'help'], ['Legal', 'legal']].map(([x, k]) => (
        <Pressable key={k} onPress={() => router.push('/s/' + k)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><H size={16} style={{ textAlign: 'left' }}>{x}</H><Feather name="chevron-right" size={16} color={C.y300} /></Pressable>))}</Card>
      <Btn label="Log out" onPress={logout} />
    </View></Screen>
  );
}
