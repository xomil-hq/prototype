import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { FlamesBar, IconBtn } from './ui';
import MeButton from './MeButton';
import { api } from './api';

// Top row on Experience / Flames tabs: six-flame progress (stickers) + filters + your photo (Settings).
export default function TabHeader() {
  const router = useRouter(), [lit, setLit] = useState(0), [me, setMe] = useState(null);
  useFocusEffect(useCallback(() => {
    api('/rewards').then(r => setLit(r.stickers)).catch(() => {});
    api('/me').then(setMe).catch(() => {});
  }, []));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable onPress={() => router.push('/rewards')} accessibilityLabel="Reward journey"><FlamesBar lit={lit} /></Pressable>
      <View style={{ flex: 1 }} />
      <IconBtn name="sliders" label="Filters" onPress={() => router.push('/filters')} />
      <MeButton me={me} />
    </View>
  );
}
