import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Btn, Panel, TitleBar, Slider, Toggle } from '../src/ui';
import { api } from '../src/api';
import { getStore, setStore } from '../src/store';
import { C, R } from '../src/theme';

const DEFAULTS = { age: 50, distance: 80, verified: true };
const Box = ({ children }) => <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 14, gap: 10 }}>{children}</View>;

// 03.03 / 03.04 Filters.
export default function Filters() {
  const router = useRouter();
  const [f, setF] = useState(getStore().homeFilters), [count, setCount] = useState(0);
  useEffect(() => { api('/events').then(e => setCount(e.length)).catch(() => {}); }, []);
  const set = patch => setF(x => ({ ...x, ...patch }));
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <TitleBar title="Filters" onClose={() => router.back()} />
      <Panel>
        <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.y300, alignItems: 'center', justifyContent: 'center' }}><Feather name="users" size={14} color={C.maroon} /></View>
          <View><T size={13} med color={C.y100} style={{ textAlign: 'left' }}>{count} matches</T><T size={11} style={{ textAlign: 'left' }}>Based on your current filters</T></View>
        </View>
        <T size={12} color={C.p700} style={{ textAlign: 'left' }}>Age range</T>
        <Box><T size={12} style={{ textAlign: 'left' }}>Between 18 and {f.age}</T><Slider value={f.age} min={18} max={80} onChange={age => set({ age })} /></Box>
        <T size={12} color={C.p700} style={{ textAlign: 'left' }}>Distance</T>
        <Box><T size={12} style={{ textAlign: 'left' }}>Up to {f.distance} kilometres away</T><Slider value={f.distance} min={1} max={150} onChange={distance => set({ distance })} /></Box>
        <T size={12} color={C.p700} style={{ textAlign: 'left' }}>Verification Status</T>
        <Box><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T size={12}>Verified only</T><Toggle value={f.verified} onChange={verified => set({ verified })} /></View></Box>
      </Panel>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn label="Reset" light style={{ flex: 1 }} onPress={() => setF(DEFAULTS)} />
        <Btn label="Apply" style={{ flex: 1, backgroundColor: C.maroon }} textColor={C.y300} onPress={() => { setStore({ homeFilters: f }); router.back(); }} />
      </View>
    </View></Screen>
  );
}
