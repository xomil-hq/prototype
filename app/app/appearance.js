import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, TitleBar, Grid } from '../src/ui';
import { C, R, VARIANTS } from '../src/theme';
import { Press, Enter, useDesign } from '../src/motion';
import { useLayout } from '../src/layout';

// A small table card drawn in the variation's own colours, type and corners, so you see it before picking it.
function Preview({ v }) {
  const c = v.C, f = v.F, r = v.R, sans = f.head === f.med;
  return (
    <View style={{ backgroundColor: c.bg, borderRadius: r.m, padding: 12, gap: 10 }}>
      <View style={{ backgroundColor: c.s1, borderRadius: r.m, paddingVertical: 10, paddingRight: 12, paddingLeft: 18, gap: 4, overflow: 'hidden' }}>
        {v.V.stripe === 'dot'
          ? <View style={{ position: 'absolute', left: 7, top: 15, width: 6, height: 6, borderRadius: 3, backgroundColor: '#C8341F' }} />
          : <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: '#C8341F' }} />}
        <Text style={{ fontFamily: f.body, fontSize: 11, color: c.t2 }}>Fri 8:00 PM · Bandra</Text>
        <Text style={{ fontFamily: f.head, fontSize: 18, letterSpacing: sans ? -0.36 : 0, color: c.t1 }}>Supper at the long table</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
          <View style={{ backgroundColor: c.s2, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ fontFamily: f.med, fontSize: 11, color: c.ok }}>3 seats left</Text></View>
          <View style={{ backgroundColor: c.accent, borderRadius: r.s, paddingHorizontal: 12, height: 28, justifyContent: 'center' }}>
            <Text style={{ fontFamily: f.med, fontSize: 12, color: c.accentInk }}>Save a seat</Text></View>
        </View>
      </View>
    </View>
  );
}

// Settings > Appearance: pick one of the design variations. The choice is saved on this device.
export default function Appearance() {
  const router = useRouter(), { id, set } = useDesign(), { desktop } = useLayout();
  return (
    <Screen bg={C.bg}><View style={{ gap: 16 }}>
      <TitleBar title="Appearance" onClose={() => router.back()} />
      <T size={14} color={C.t2} style={{ textAlign: 'left' }}>Four looks for the same room. Your pick is saved on this device.</T>
      <Grid cols={desktop ? 2 : 1} gap={12}>
        {Object.entries(VARIANTS).map(([k, v], i) => {
          const on = k === id;
          return (
            <Enter key={k} index={i}>
              <Press onPress={() => !on && set(k)} scaleTo={0.98} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={v.label}
                style={({ hovered }) => ({ backgroundColor: hovered && !on ? C.s2 : C.s1, borderRadius: R.m, padding: 12, gap: 10, borderWidth: 1.5, borderColor: on ? C.t1 : 'transparent' })}>
                <Preview v={v} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <T size={16} med style={{ textAlign: 'left', flex: 1 }}>{v.label}</T>
                  {on ? <Feather name="check" size={18} color={C.t1} /> : null}
                </View>
                <T size={13} color={C.t2} style={{ textAlign: 'left' }}>{v.note}</T>
              </Press>
            </Enter>);
        })}
      </Grid>
    </View></Screen>
  );
}
