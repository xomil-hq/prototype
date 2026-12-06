import React, { useEffect, useState } from 'react';
import { View, Pressable, ScrollView, ActivityIndicator, Linking, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { T, Btn, Chip } from '../src/ui';
import MapView from '../src/MapView';
import { api, fmtDate } from '../src/api';
import { embedUrl, staticUrl, searchUrl, directionsUrl } from '../src/maps';
import { C, R } from '../src/theme';

// The drawing shown when there's no map to embed (phones without a Google Maps key, or a place we couldn't find).
const Rings = ({ label }) => (
  <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
    <Svg width={300} height={300} style={{ position: 'absolute' }}>
      <Circle cx={150} cy={150} r={150} fill={C.s3} /><Circle cx={150} cy={150} r={122} fill={C.s2} /><Circle cx={150} cy={150} r={95} fill={C.s1} />
    </Svg>
    {label ? <View style={{ backgroundColor: C.s1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}><T size={13} color={C.t1}>{label}</T></View> : null}
  </View>);

// 04.06 / 04.07 Where you're going. People seated at the table (booked, or joined through an invite) see
// the exact place on a map with directions; everyone else sees the neighbourhood until they reserve.
// `stop`: which stop of the itinerary to show first.
export default function Location() {
  const router = useRouter(), { id, stop } = useLocalSearchParams();
  const [data, setData] = useState(null), [i, setI] = useState(Number(stop) || 0);
  useEffect(() => { api(`/events/${id}/places`).then(setData).catch(() => router.back()); }, [id]);
  if (!data) return <View style={{ flex: 1, backgroundColor: C.s1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.t1} /></View>;

  const stops = data.stops, s = stops[Math.min(i, stops.length - 1)] || { hidden: true, title: data.title }, area = data.area;
  // What the map shows: the exact place when you may see it, otherwise only the neighbourhood.
  const view = !s.hidden ? { query: s.query, lat: s.lat, lng: s.lng, approx: s.approx, zoom: 16 }
    : { query: area.name, lat: area.lat, lng: area.lng, approx: true, zoom: 14 };
  const label = !s.hidden ? `Map of ${s.place}` : `Map of ${area.name || 'the area'}`;
  const open = url => Linking.openURL(url).catch(() => {});
  const note = !s.hidden ? (s.approx ? 'We couldn’t pin the exact spot, so the map shows the neighbourhood. Use Directions to search for the place.' : '')
    : s.later && data.seated ? 'This stop is revealed when you check in at the one before it.'
    : 'Reserve your seat to see the exact place. For now, here’s the neighbourhood.';

  return (
    <View style={{ flex: 1, backgroundColor: C.s1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 36, gap: 18, alignItems: 'center' }}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ position: 'absolute', top: 14, alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' }} accessibilityLabel="Close" />
        <View style={{ width: '100%', maxWidth: 720, gap: 18 }}>
          <T size={12} color={C.t2}>{data.title} · {fmtDate(data.date)}</T>
          {stops.length > 1 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
              {stops.map((x, k) => <Chip key={k} label={`${x.time} · ${x.title}`} active={k === i} onPress={() => setI(k)} />)}
            </View>)}

          <MapView embed={embedUrl(view)} image={Platform.OS !== 'web' ? staticUrl(view) : null} label={label}
            fallback={<Rings label={!s.hidden ? s.place : ''} />} />

          <View style={{ borderRadius: R.s, borderWidth: 1, borderColor: C.line, backgroundColor: C.s2, padding: 16, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <Feather name="map-pin" size={14} color={C.t1} />
              <T size={13} style={{ textAlign: 'left' }}>{s.title} at </T>
              {!s.hidden ? <T size={13} med>{s.place}</T>
                : s.later ? <T size={13} med>a place revealed at check-in</T>
                : <View style={{ width: 70, height: 14, borderRadius: 4, backgroundColor: C.s3 }} />}
            </View>
            <T size={12} style={{ textAlign: 'left' }}>{!s.hidden ? s.address || area.name : area.name}{s.time ? ` · ${s.time}` : ''}</T>
            {note ? <T size={11} color={C.t2} style={{ textAlign: 'left' }}>{note}</T> : null}
          </View>

          {!s.hidden ? (
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Btn label="Directions" icon="navigation" onPress={() => open(directionsUrl(view))} />
              <Btn label="Open in Google Maps" icon="external-link" secondary onPress={() => open(searchUrl(view))} />
            </View>
          ) : area.name ? (
            <Btn label="View the area in Google Maps" icon="external-link" secondary onPress={() => open(searchUrl(view))} />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
