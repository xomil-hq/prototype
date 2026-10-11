import React from 'react';
import { View, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { H, T, Card } from './ui';
import { fmtDate } from './api';
import { C, R } from './theme';

export default function EventCard({ ev, onPress }) {
  return (
    <Card dark onPress={onPress} style={{ gap: 12 }}>
      <View style={{ height: 135, borderRadius: R.s, backgroundColor: C.p700, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="calendar" size={36} color={C.pink} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 8 }}>
          <H size={26} style={{ textAlign: 'left' }}>{ev.title}</H>
          <T size={14} style={{ textAlign: 'left' }}>📍 {ev.area}</T>
          <T size={14} style={{ textAlign: 'left' }}>🗓 {fmtDate(ev.date)}</T>
        </View>
        <View style={{ width: 100, padding: 10, borderRadius: R.s, backgroundColor: C.p700, borderWidth: 1, borderColor: C.p50 }}>
          <T size={14}>{ev.seats} seat{ev.seats === 1 ? '' : 's'} remaining</T>
        </View>
      </View>
    </Card>
  );
}
