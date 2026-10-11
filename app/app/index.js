import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { api } from '../src/api';
import { Logo } from '../src/ui';
import { C } from '../src/theme';

export default function Splash() {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(async () => {
      try { const me = await api('/me'); router.replace(me.onboarded ? '/(tabs)' : '/profile-setup'); }
      catch { router.replace('/intro'); }
    }, 1400);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={420} height={420} style={{ position: 'absolute' }} viewBox="0 0 420 420">
        <Circle cx="210" cy="210" r="210" fill={C.y300} /><Circle cx="210" cy="210" r="165" fill="#fdecc6" /><Circle cx="210" cy="210" r="120" fill={C.y100} />
      </Svg>
      <Logo />
    </View>
  );
}
