import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Screen, H, T, Field, Sheet } from '../../src/ui';
import EventCard from '../../src/EventCard';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C } from '../../src/theme';

export default function Home() {
  const router = useRouter();
  const [me, setMe] = useState({}), [events, setEvents] = useState([]), [q, setQ] = useState('');
  const load = useCallback(() => {
    api('/me').then(setMe).catch(() => router.replace('/intro'));
    api('/events' + (q ? '?q=' + encodeURIComponent(q) : '')).then(setEvents).catch(() => {});
  }, [q]);
  useFocusEffect(load);
  const invite = events[0];
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <H size={40} color={C.maroon}>Hi {(me.name || '').split(' ')[0]}!</H>
        <Pressable onPress={() => router.push('/settings')} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
          <H size={16} color={C.y300}>{(me.name || 'S')[0]}</H></Pressable>
      </View>
      <Field value={q} onChangeText={setQ} placeholder="Search event.." style={{ backgroundColor: C.y100, color: C.p700, height: 38, borderColor: C.y100 }} />
      {invite && (
        <Sheet><T size={14} color={C.p700} style={{ textAlign: 'left', marginBottom: 12 }}>Invites</T>
          <Pressable onPress={() => router.push('/event/' + invite._id)} style={{ backgroundColor: C.maroon, borderRadius: 8, overflow: 'hidden' }}>
            <View style={{ padding: 20, gap: 12 }}>
              <H size={28}>{invite.title}</H><T size={15}>{invite.area}</T>
              <T size={11}>{fmtDate(invite.date)}  ·  {fmtTime(invite.date)} onwards</T></View>
            <View style={{ backgroundColor: C.p700, padding: 12 }}><T>🔔 Reply by 4:00 PM today</T></View>
          </Pressable></Sheet>)}
      <Sheet><T size={14} color={C.p700} style={{ textAlign: 'left', marginBottom: 12 }}>Trending Events</T>
        <View style={{ gap: 12 }}>{events.map(ev => <EventCard key={ev._id} ev={ev} onPress={() => router.push('/event/' + ev._id)} />)}
          {!events.length && <T color={C.p700}>No events found.</T>}</View></Sheet>
    </View></Screen>
  );
}
