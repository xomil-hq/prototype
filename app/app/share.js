import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Btn, Panel, CloseBtn, IconBtn } from '../src/ui';
import { InviteCard } from '../src/EventCard';
import { api } from '../src/api';
import { shareInvite } from '../src/store';
import { C, R } from '../src/theme';

// 03.05-03.07 Share card: preview the invite, then open the system share sheet.
export default function ShareCard() {
  const router = useRouter(), { id } = useLocalSearchParams(), [ev, setEv] = useState(null);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  if (!ev) return <Screen bg={C.y300}><T color={C.maroon}>Loading…</T></Screen>;
  const full = ev.seats < 1;
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconBtn name="chevron-up" size={28} label="Collapse" onPress={() => router.back()} />
        <CloseBtn onPress={() => router.back()} />
      </View>
      <Panel title="Invites"><InviteCard ev={ev} /></Panel>
      {full ? (
        <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 18, gap: 8, alignItems: 'center' }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.y300, alignItems: 'center', justifyContent: 'center' }}><Feather name="users" size={13} color={C.maroon} /></View>
          <T med color={C.y100}>No seats left</T>
          <T size={12}>This contact list is full. No more seats are available.</T>
        </View>
      ) : <Btn label="Share invite" icon="share" onPress={() => shareInvite(ev)} />}
    </View></Screen>
  );
}
