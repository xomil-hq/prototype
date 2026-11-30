import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Panel, MenuList, TitleBar } from '../../src/ui';
import { LEGAL } from '../../src/data';
import { C } from '../../src/theme';

// 11.01 Legal.
export default function Legal() {
  const router = useRouter();
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title="Legal" onClose={() => router.back()} />
      <Panel><MenuList items={['privacy', 'terms', 'guidelines', 'refund'].map(k => [LEGAL[k].title, () => router.push('/legal/' + k)])} /></Panel>
    </View></Screen>
  );
}
