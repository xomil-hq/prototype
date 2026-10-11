import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Sheet, Card } from '../../src/ui';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C } from '../../src/theme';

export default function EventDetail() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [ev, setEv] = useState(null);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  if (!ev) return <Screen bg={C.y300}><T color={C.maroon}>Loading…</T></Screen>;
  const multi = ev.stops.length > 1;
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <Pressable onPress={() => router.back()} style={{ alignSelf: 'flex-end', width: 28, height: 28, borderRadius: 14, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="x" size={16} color={C.y300} /></Pressable>
      <H size={32} color={C.maroon}>{ev.title}</H>
      <T size={11} color={C.maroon}>{fmtDate(ev.date)}  ·  {fmtTime(ev.date)} onwards</T>
      <Sheet><T size={14} color={C.p700} style={{ textAlign: 'left', marginBottom: 12 }}>Itinerary</T>
        <View style={{ gap: 12 }}>{ev.stops.map((s, i) => (
          <Card key={i} dark style={{ gap: 6 }}>
            <T size={10} style={{ textAlign: 'left' }}>{s.time}</T><H size={22} style={{ textAlign: 'left' }}>{s.title}</H>
            <T size={12} style={{ textAlign: 'left' }}>📍 {i === 0 || !multi ? s.place : 'Location revealed at check-in'}</T>
          </Card>))}</View></Sheet>
      <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
        <Pressable onPress={() => router.push('/decline?id=' + id)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="x" size={20} color={C.y300} /></Pressable>
        <Btn label="Yes" light onPress={() => router.push('/reserve?id=' + id)} disabled={ev.seats < 1} />
      </View>
      {ev.seats < 1 && <T color={C.maroon}>No seats left.</T>}
    </View></Screen>
  );
}
