import React from 'react';
import { View, Pressable, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import MaterialCommunityIcons from './FlamesIcon';
import { H, T } from './ui';
import { fmtDate, fmtTime } from './api';
import { C, R } from './theme';
import { useLayout } from './layout';

const SeatsBox = ({ seats }) => (
  <View style={{ width: 92, paddingVertical: 10, paddingHorizontal: 6, borderRadius: R.s, backgroundColor: C.p700, borderWidth: 1, borderColor: C.p50 }}>
    <T size={12} color={C.p50}>{seats > 0 ? `${seats} seat${seats === 1 ? '' : 's'} remaining` : 'No seats left'}</T>
  </View>
);

// Trending event card (03.01): photo, title, location, date, seats left.
export default function EventCard({ ev, onPress, style }) {
  const { desktop } = useLayout(), imgH = desktop ? 190 : 130;
  return (
    <Pressable onPress={onPress} style={[{ backgroundColor: C.maroon, borderRadius: R.s, padding: 10, gap: 10 }, style]}>
      {ev.image
        ? <Image source={{ uri: ev.image }} style={{ height: imgH, borderRadius: R.s }} />
        : <View style={{ height: imgH, borderRadius: R.s, backgroundColor: C.p700, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={40} color={C.pink} /></View>}
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 6 }}>
          <H size={22} style={{ textAlign: 'left' }}>{ev.title}</H>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Feather name="map-pin" size={12} color={C.y300} /><T size={12}>{ev.area}</T></View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Feather name="calendar" size={12} color={C.y300} /><T size={12}>{fmtDate(ev.date)}</T></View>
        </View>
        <SeatsBox seats={ev.seats} />
      </View>
    </Pressable>
  );
}

// Date + time chips used on invite and confirmation cards.
export const InfoChips = ({ ev }) => (
  <View style={{ flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.pink, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 }}>
    <Feather name="calendar" size={11} color={C.y300} /><T size={10}>{fmtDate(ev.date)}</T>
    <T size={10}>{fmtTime(ev.date)} onwards</T><Feather name="clock" size={11} color={C.y300} />
  </View>
);

// Invite card (03.01 Invites carousel, 06.06 confirmation).
export function InviteCard({ ev, onPress, footer = true, badge, style }) {
  return (
    <Pressable onPress={onPress} style={[{ backgroundColor: C.maroon, borderRadius: R.s, overflow: 'visible', marginTop: badge ? 22 : 0 }, style]}>
      {badge && (
        <View style={{ position: 'absolute', top: -22, alignSelf: 'center', width: 44, height: 44, borderRadius: 22, backgroundColor: C.y300, borderWidth: 2, borderColor: C.pink, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
          <MaterialCommunityIcons name="glass-cocktail" size={24} color={C.maroon} /></View>)}
      <View style={{ flexGrow: 1, justifyContent: 'center', padding: 18, paddingTop: badge ? 28 : 18, gap: 10 }}>
        <H size={24}>{ev.title}</H>
        <T size={13}>{ev.area}</T>
        <InfoChips ev={ev} />
      </View>
      {footer && (
        <View style={{ backgroundColor: C.p700, padding: 10, flexDirection: 'row', justifyContent: 'center', gap: 6, borderBottomLeftRadius: R.s, borderBottomRightRadius: R.s }}>
          <Feather name="bell" size={13} color={C.y300} /><T size={12}>Reply by 4:00 PM today</T>
        </View>)}
    </Pressable>
  );
}
