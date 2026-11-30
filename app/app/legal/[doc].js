import React from 'react';
import { View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen, H, T, TitleBar } from '../../src/ui';
import { LEGAL } from '../../src/data';
import { C, R } from '../../src/theme';

// 11.02 Privacy Policy, 11.03 Terms & Conditions, 11.04 Community Guidelines, Refund & Cancellation.
export default function LegalDoc() {
  const router = useRouter(), { doc } = useLocalSearchParams(), d = LEGAL[doc] || LEGAL.privacy;
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title={d.title} onClose={() => router.back()} size={32} />
      <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 16, gap: 10 }}>
        {d.updated && <T size={12} color={C.y100} style={{ textAlign: 'left' }}>{d.updated}</T>}
        {d.intro && <><H size={20} style={{ textAlign: 'left' }}>{d.intro[0]}</H><T size={12} color={C.y100} style={{ textAlign: 'left' }}>{d.intro[1]}</T></>}
        {d.sections.map(([h, body]) => (
          <View key={h} style={{ gap: 4 }}>
            <H size={13} color={C.y300} style={{ textAlign: 'left' }}>{h}</H>
            <T size={12} color={C.y100} style={{ textAlign: 'left', lineHeight: 18 }}>{body}</T>
          </View>))}
      </View>
    </View></Screen>
  );
}
