import React from 'react';
import { View, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { H, T } from './ui';
import { C, R } from './theme';

// Gift card tile from "Your Collections" (06.04, 09.08, 09.12).
export default function GiftCard({ g, selected, onPress, dim }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 8, borderRadius: R.s,
      backgroundColor: C.p700, borderWidth: 1, borderColor: selected ? C.y300 : 'rgba(255,167,189,0.4)', opacity: dim ? 0.35 : 1 }}>
      <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.y300, borderWidth: 2, borderColor: C.pink, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialCommunityIcons name="gift-outline" size={26} color={C.maroon} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <H size={13} style={{ textAlign: 'left' }}>{g.title}</H>
        <T size={9} color={C.p50} style={{ textAlign: 'left' }}>{g.body}</T>
      </View>
    </Pressable>
  );
}
