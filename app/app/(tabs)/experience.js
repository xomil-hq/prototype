import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Screen, H, T, Sheet } from '../../src/ui';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C } from '../../src/theme';

export default function Experience() {
  const router = useRouter(), [events, setEvents] = useState([]);
  useFocusEffect(useCallback(() => { api('/events').then(setEvents).catch(() => {}); }, []));
  return (
    <Screen bg={C.y300}><Sheet>
      <T size={14} color={C.p700} style={{ textAlign: 'left', marginBottom: 12 }}>Your Experience</T>
      <View style={{ backgroundColor: C.maroon, borderRadius: 8, padding: 16, gap: 14 }}>
        {events.map(ev => (
          <Pressable key={ev._id} onPress={() => router.push('/event/' + ev._id)} style={{ gap: 4 }}>
            <T size={11} style={{ textAlign: 'left' }}>{fmtDate(ev.date)} · {fmtTime(ev.date)} · {ev.area}</T>
            <H size={16} style={{ textAlign: 'left' }}>{ev.title}</H></Pressable>))}
      </View></Sheet></Screen>
  );
}
