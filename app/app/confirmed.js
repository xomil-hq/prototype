import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Card, Sheet } from '../src/ui';
import { api, fmtDate, fmtTime } from '../src/api';
import { C } from '../src/theme';

export default function Confirmed() {
  const router = useRouter(), { id } = useLocalSearchParams(), [ev, setEv] = useState(null);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => {}); }, [id]);
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <Pressable onPress={() => router.replace('/(tabs)')} style={{ alignSelf: 'flex-end', width: 28, height: 28, borderRadius: 14, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="x" size={16} color={C.y300} /></Pressable>
      <H size={30} color={C.maroon}>Thank you for booking a table with us!</H>
      <T color={C.p700}>Your reservation has been confirmed</T>
      {ev && <Sheet><Card dark style={{ gap: 10 }}><H size={30}>{ev.title}</H><T size={15}>{ev.area}</T>
        <T size={11}>{fmtDate(ev.date)}  ·  {fmtTime(ev.date)} onwards</T></Card></Sheet>}
      <Card dark style={{ gap: 8 }}><T color={C.y100} med>You've earned a new sticker!</T><T>Complete your sticker collection to unlock rewards</T></Card>
    </View></Screen>
  );
}
