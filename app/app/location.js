import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { T } from '../src/ui';
import { api, fmtDate } from '../src/api';
import { C, R } from '../src/theme';

// 04.06 / 04.07 Location hidden until booked, then revealed.
export default function Location() {
  const router = useRouter(), { id } = useLocalSearchParams(), [ev, setEv] = useState(null);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  if (!ev) return <View style={{ flex: 1, backgroundColor: C.s1 }} />;
  const stop = ev.stops[0], revealed = !!ev.booking;
  return (
    <View style={{ flex: 1, backgroundColor: C.s1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 30, overflow: 'hidden' }}>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ position: 'absolute', top: 16, width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' }} accessibilityLabel="Close" />
      <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={300} height={300} style={{ position: 'absolute' }}>
          <Circle cx={150} cy={150} r={150} fill={C.s3} /><Circle cx={150} cy={150} r={122} fill={C.s2} /><Circle cx={150} cy={150} r={95} fill={C.s1} />
        </Svg>
        {revealed && <View style={{ backgroundColor: C.s1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}><T size={13} color={C.t1}>{stop.place}</T></View>}
      </View>
      <View style={{ alignSelf: 'stretch', maxWidth: 440, borderRadius: R.s, borderWidth: 1, borderColor: C.line, backgroundColor: C.s2, padding: 16, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Feather name="map-pin" size={14} color={C.t1} />
          <T size={13} style={{ textAlign: 'left' }}>{stop.title} at </T>
          {revealed ? <T size={13} med>{stop.place}</T> : <View style={{ width: 70, height: 14, borderRadius: 4, backgroundColor: C.s3 }} />}
        </View>
        <T size={12} style={{ textAlign: 'left' }}>{revealed ? ev.area : `the location details will be revealed by 4:00 PM on ${fmtDate(ev.date)}.`}</T>
      </View>
      {!revealed && <T size={11} color={C.t2}>Reserve your seat to see where you're going.</T>}
    </View>
  );
}
