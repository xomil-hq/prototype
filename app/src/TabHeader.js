import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { FlamesBar, IconBtn } from './ui';
import { api } from './api';

// Top row on Experience / Flames tabs: six-flame progress (stickers) + filters + settings.
export default function TabHeader() {
  const router = useRouter(), [lit, setLit] = useState(0);
  useFocusEffect(useCallback(() => { api('/rewards').then(r => setLit(r.stickers)).catch(() => {}); }, []));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable onPress={() => router.push('/rewards')} accessibilityLabel="Reward journey"><FlamesBar lit={lit} /></Pressable>
      <View style={{ flex: 1 }} />
      <IconBtn name="sliders" label="Filters" onPress={() => router.push('/filters')} />
      <IconBtn name="user" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}
