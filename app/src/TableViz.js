import React from 'react';
import { View } from 'react-native';
import { T } from './ui';
import { C, tableColor } from './theme';

// Flames "the table": a round table with a seat for each place. Taken seats are filled with the
// person's colour and initial, yours is outlined, open seats are dashed. The middle counts open seats.
// Below ~120px (the pods list) it draws a compact version: smaller seats, no initials, just the count.
export function TableViz({ members = [], capacity, me, size = 224 }) {
  const small = size < 120;
  const n = Math.max(2, Math.min(12, capacity || members.length || 6));
  const seats = [...members.slice(0, n)];
  while (seats.length < n) seats.push(null);
  const open = seats.filter(s => !s).length, seat = small ? Math.round(size * 0.17) : 36, r = size * (small ? 0.4 : 0.44), ring = small ? 3 : 4;
  return (
    <View accessibilityRole="image" accessibilityLabel={`${n - open} of ${n} seats taken`} style={{ width: size, height: size, alignSelf: 'center' }}>
      <View style={{ position: 'absolute', top: size * 0.2, left: size * 0.2, right: size * 0.2, bottom: size * 0.2, borderRadius: size,
        backgroundColor: C.s1, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
        <T size={small ? 12 : 24} med>{open}</T>
        {!small && <T size={12} color={C.t2}>open seat{open === 1 ? '' : 's'}</T>}
      </View>
      {seats.map((s, i) => {
        const a = (-90 + (i * 360) / n) * (Math.PI / 180);
        const pos = { position: 'absolute', left: size / 2 + r * Math.cos(a) - seat / 2, top: size / 2 + r * Math.sin(a) - seat / 2, width: seat, height: seat, borderRadius: seat / 2 };
        if (!s) return <View key={'o' + i} style={[pos, { borderWidth: small ? 1 : 1.5, borderStyle: 'dashed', borderColor: C.t3 }]} />;
        const [c, fg] = tableColor(s._id), mine = String(s._id) === String(me);
        return (
          <React.Fragment key={s._id}>
            {mine && <View style={[pos, { left: pos.left - ring, top: pos.top - ring, width: seat + ring * 2, height: seat + ring * 2, borderRadius: seat, borderWidth: small ? 1.5 : 2, borderColor: C.t1 }]} />}
            <View accessibilityLabel={mine ? 'You' : s.name}
              style={[pos, { backgroundColor: c, borderWidth: small ? 1 : 2, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }]}>
              {!small && <T size={14} med color={fg}>{String(s.name || '?').slice(0, 1).toUpperCase()}</T>}
            </View>
          </React.Fragment>);
      })}
    </View>
  );
}

// "Label ........ value" row (Flames detail leaders).
export const Leader = ({ label, value }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
    <T size={14} color={C.t2}>{label}</T>
    <View style={{ flex: 1, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: C.line, marginBottom: 5 }} />
    <T size={14} med style={{ textAlign: 'right', flexShrink: 1 }}>{value}</T>
  </View>);
