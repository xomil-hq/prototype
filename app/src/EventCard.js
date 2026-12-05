import React from 'react';
import { View, Pressable, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import MaterialCommunityIcons from './FlamesIcon';
import { H, T, Pill } from './ui';
import { fmtDate, fmtTime } from './api';
import { C, R, V, tableColor } from './theme';
import { Press } from './motion';
import { useLayout } from './layout';

// The table's colour as data: a 4px stripe down the left edge.
// The Distilled variation shows it as a small dot in the gutter instead.
export const Stripe = ({ id }) => V.stripe === 'dot'
  ? <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: 18, width: 6, height: 6, borderRadius: 3, backgroundColor: tableColor(id)[0] }} />
  : <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: tableColor(id)[0] }} />;
const seatsTone = n => (n < 1 ? 'warn' : n <= 2 ? 'warn' : 'ok');
export const seatsLabel = n => (n > 0 ? `${n} seat${n === 1 ? '' : 's'} left` : 'Full');

// Event card (Flames table card): optional photo, kind + seats, title, when and where.
export default function EventCard({ ev, onPress, style }) {
  const { desktop } = useLayout(), imgH = desktop ? 170 : 120;
  return (
    <Press onPress={onPress} scaleTo={0.98} style={({ hovered, pressed }) => [{ backgroundColor: hovered || pressed ? C.s2 : C.s1, borderRadius: R.m, overflow: 'hidden', paddingVertical: 12, paddingRight: 16, paddingLeft: 20, gap: 4 }, style]}>
      <Stripe id={ev._id} />
      {ev.image ? <Image source={{ uri: ev.image }} style={{ height: imgH, borderRadius: R.s, marginBottom: 8 }} /> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <MaterialCommunityIcons name="silverware-fork-knife" size={13} color={C.t2} />
          <T size={12} color={C.t2} numberOfLines={1} style={{ textAlign: 'left' }}>{ev.stops?.length > 1 ? `${ev.stops.length} stops` : 'One stop'}</T>
        </View>
        <T size={14} med>₹{ev.price ?? 300}</T>
      </View>
      <H size={20} style={{ textAlign: 'left', marginTop: 4 }}>{ev.title}</H>
      <T size={14} color={C.t2} style={{ textAlign: 'left' }}>{fmtDate(ev.date)}, {fmtTime(ev.date)} · {ev.area}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
        <Pill tone={seatsTone(ev.seats)}>{seatsLabel(ev.seats)}</Pill>
      </View>
    </Press>
  );
}

// Date + time line used on invite and confirmation cards.
export const InfoChips = ({ ev }) => (
  <View style={{ flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 8, backgroundColor: C.s2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
    <Feather name="calendar" size={12} color={C.t2} /><T size={12} color={C.t2}>{fmtDate(ev.date)}</T>
    <T size={12} color={C.t2}>· {fmtTime(ev.date)} onwards</T>
  </View>
);

// Invite card (Home invites carousel, confirmation): Flames "feature" card.
export function InviteCard({ ev, onPress, footer = true, badge, style }) {
  return (
    <Press onPress={onPress} scaleTo={0.98} style={({ hovered, pressed }) => [{ backgroundColor: hovered || pressed ? C.s2 : C.s1, borderRadius: R.m, overflow: 'hidden', marginTop: badge ? 22 : 0 }, style]}>
      <Stripe id={ev._id} />
      {badge && (
        <View style={{ alignSelf: 'center', marginTop: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: C.s3, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialCommunityIcons name="glass-cocktail" size={24} color={C.accent} /></View>)}
      <View style={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingLeft: 20, gap: 8 }}>
        <H size={28}>{ev.title}</H>
        <T size={14} color={C.t2}>{ev.area}</T>
        <InfoChips ev={ev} />
      </View>
      {footer && (
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginLeft: 20, marginRight: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          <Feather name="bell" size={13} color={C.t2} /><T size={14} color={C.t2}>Reply by 4:00 PM today</T>
        </View>)}
    </Press>
  );
}
