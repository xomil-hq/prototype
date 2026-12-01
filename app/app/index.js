import React, { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import { api } from '../src/api';
import { Logo } from '../src/ui';
import { C } from '../src/theme';

const MIN_SPLASH_MS = 500; // just long enough not to flash; the session check runs at the same time

export default function Splash() {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    const wait = new Promise(r => setTimeout(r, MIN_SPLASH_MS));
    (async () => {
      let to = '/intro';
      try {
        // No saved login: skip the network call entirely.
        if (await AsyncStorage.getItem('token')) { const me = await api('/me'); to = me.onboarded ? '/(tabs)' : '/profile-setup'; }
      } catch {}
      await wait;
      if (live) router.replace(to);
    })();
    return () => { live = false; };
  }, []);
  // The circles were a fixed 420px, wider than most phones, which made the page draggable sideways.
  // Size them to the screen and clip anything outside it.
  const { width, height } = useWindowDimensions();
  const d = Math.min(420, width - 24, height - 24);
  return (
    <View style={{ flex: 1, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Svg width={d} height={d} style={{ position: 'absolute' }} viewBox="0 0 420 420">
        <Circle cx="210" cy="210" r="210" fill={C.y300} /><Circle cx="210" cy="210" r="165" fill="#fdecc6" /><Circle cx="210" cy="210" r="120" fill={C.y100} />
      </Svg>
      <Logo />
    </View>
  );
}
