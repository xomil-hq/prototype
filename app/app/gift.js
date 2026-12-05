import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, BackBtn } from '../src/ui';
import GiftCard from '../src/GiftCard';
import { api } from '../src/api';
import { GIFT_CARDS } from '../src/data';
import { C } from '../src/theme';

// 09.08 / 09.09 Gift a reward to a friend.
export default function Gift() {
  const router = useRouter(), { uid } = useLocalSearchParams();
  const [f, setF] = useState(null), [sel, setSel] = useState(null);
  useEffect(() => { api('/flames').then(l => setF(l.find(x => x.user._id === uid))).catch(() => {}); }, [uid]);
  const send = async () => {
    try { await api('/flames/' + uid, { method: 'PUT', body: { gifts: [...new Set([...(f?.gifts || []), sel])] } }); router.back(); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  return (
    <Screen><View style={{ flex: 1, gap: 12 }}>
      <BackBtn onPress={() => router.back()} />
      <H size={26} style={{ textAlign: 'left' }}>What would you like to gift {f ? f.user.name.split(' ')[0] : ''}?</H>
      <T size={12} style={{ textAlign: 'left' }}>Your Collections</T>
      {GIFT_CARDS.map(g => <GiftCard key={g.id} g={g} selected={sel === g.id} onPress={() => setSel(sel === g.id ? null : g.id)} />)}
      <View style={{ flex: 1, minHeight: 30 }} />
      {sel && (
        <Pressable onPress={send} hitSlop={4} accessibilityLabel="Send gift" style={{ alignSelf: 'flex-end', width: 48, height: 36, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="gift" size={18} color={C.accentInk} /></Pressable>)}
    </View></Screen>
  );
}
