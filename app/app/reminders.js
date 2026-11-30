import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Panel, MenuList, TitleBar } from '../src/ui';
import { api, fmtDate, fmtTime } from '../src/api';
import { C, R } from '../src/theme';

const startsIn = d => {
  const h = Math.round((new Date(d) - Date.now()) / 36e5);
  return h <= 0 ? 'Happening now' : h < 24 ? `Starts in ${h} hour${h === 1 ? '' : 's'}` : `Starts in ${Math.round(h / 24)} days`;
};

// 10.07 Event Reminder: your next booked event and the rest of your bookings.
export default function Reminders() {
  const router = useRouter(), [list, setList] = useState([]);
  useFocusEffect(useCallback(() => {
    api('/bookings').then(b => setList(b.map(x => x.event).filter(e => e && new Date(e.date) > Date.now() - 864e5).sort((a, b) => new Date(a.date) - new Date(b.date)))).catch(() => {});
  }, []));
  const [next, ...rest] = list;
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title={'Event\nReminder'} onClose={() => router.back()} />
      {next ? (
        <Panel>
          <Pressable onPress={() => router.push('/event/' + next._id)} style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row' }}><T size={11} style={{ flex: 1, textAlign: 'left' }}>Next Event</T><Feather name="bell" size={13} color={C.y300} /></View>
            <H size={24} style={{ textAlign: 'left' }}>{next.title}</H>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Feather name="calendar" size={12} color={C.y300} /><T size={11}>{fmtDate(next.date)} • {fmtTime(next.date)}</T></View>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Feather name="map-pin" size={12} color={C.y300} /><T size={11}>{next.area.split(',')[0]}</T></View>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.p700, borderRadius: 6, padding: 8 }}>
              <Feather name="clock" size={12} color={C.y300} /><T size={11}>{startsIn(next.date)}</T></View>
          </Pressable>
        </Panel>
      ) : <Panel><T color={C.p700}>No upcoming bookings. Reserve a table from Home.</T></Panel>}
      {rest.length > 0 && (
        <Panel title="Upcoming Events">
          <MenuList items={rest.map(e => [e.title, () => router.push('/event/' + e._id), `${fmtDate(e.date)} • ${fmtTime(e.date)}`])} />
        </Panel>)}
    </View></Screen>
  );
}
