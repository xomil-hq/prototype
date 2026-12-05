import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, BackBtn } from '../src/ui';
import GiftCard from '../src/GiftCard';
import { GIFT_CARDS } from '../src/data';
import { getStore, setStore } from '../src/store';
import { C } from '../src/theme';

// 06.04 / 06.05 Apply Gift Card at checkout.
export default function GiftCards() {
  const router = useRouter();
  const [sel, setSel] = useState(getStore().giftCard);
  return (
    <Screen><View style={{ flex: 1, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <BackBtn onPress={() => router.back()} /><H size={26} color={C.t1} style={{ textAlign: 'left' }}>Apply Gift Card</H>
      </View>
      <T size={12} style={{ textAlign: 'left' }}>Your Collections</T>
      {GIFT_CARDS.map(g => <GiftCard key={g.id} g={g} selected={sel === g.id} onPress={() => setSel(sel === g.id ? null : g.id)} />)}
      <View style={{ flex: 1, minHeight: 40 }} />
      {sel || getStore().giftCard ? (
        <Pressable accessibilityLabel="Apply gift card" onPress={() => { setStore({ giftCard: sel }); router.back(); }}
          style={{ alignSelf: 'flex-end', width: 48, height: 36, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name={sel ? 'plus' : 'x'} size={18} color={C.accentInk} /></Pressable>) : null}
    </View></Screen>
  );
}
