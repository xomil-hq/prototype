import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Avatar, CloseBtn, Chip } from '../src/ui';
import { api, photoUrl } from '../src/api';
import { C, R } from '../src/theme';

const Box = ({ children }) => <View style={{ borderWidth: 1, borderColor: C.pink, borderRadius: R.s, backgroundColor: C.p700, padding: 14, gap: 10 }}>{children}</View>;

// 07.04-07.06 Your group at the table.
export default function Table() {
  const router = useRouter(), { id } = useLocalSearchParams(), [ev, setEv] = useState(null), [me, setMe] = useState({});
  useFocusEffect(useCallback(() => {
    api('/events/' + id).then(setEv).catch(() => router.back());
    api('/me').then(setMe).catch(() => {});
  }, [id]));
  if (!ev) return <Screen><T>Loading…</T></Screen>;
  const invited = ev.booking?.invited || [];
  return (
    <Screen><View style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-end' }}><CloseBtn bg={C.y300} color={C.maroon} onPress={() => router.replace('/event/' + id)} /></View>
      <H size={28} color={C.y300}>{ev.title}</H>
      <Box>
        <T size={13} med color={C.y100} style={{ textAlign: 'left' }}>Your Group</T>
        <T size={12} style={{ textAlign: 'left' }}>Add friends to Your Flames</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, backgroundColor: C.y300, borderRadius: R.s, padding: 12, justifyContent: 'space-around' }}>
          {[{ _id: 'me', name: me.name || 'You', you: true }, ...invited].map(p => (
            <View key={p._id} style={{ alignItems: 'center', gap: 4 }}>
              <Avatar name={p.name} size={34} uri={photoUrl(p.you ? me : p)} bg={p.you ? C.maroon : C.p50} color={p.you ? C.y300 : C.maroon} />
              <T size={10} color={C.maroon}>{p.you ? 'You' : p.name}</T>
            </View>))}
          {invited.length < 5 && ev.seats > 0 && (
            <Pressable onPress={() => router.push('/invite?id=' + id)} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderStyle: 'dashed', borderColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
                <Feather name="plus" size={16} color={C.maroon} /></View><T size={10} color={C.maroon}>Add</T></Pressable>)}
        </View>
      </Box>
      <Box>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.y300, alignItems: 'center', justifyContent: 'center' }}><Feather name="eye" size={13} color={C.maroon} /></View>
          <T med color={C.y100}>Visibility</T>
          <T size={12}>Your matches will appear once they confirm their booking.</T>
        </View>
      </Box>
      {invited.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{invited.map(p => <Chip key={p._id} label={p.name} active />)}</View>)}
    </View></Screen>
  );
}
