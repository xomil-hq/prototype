import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../src/api';
import { Logo } from '../src/ui';
import { C } from '../src/theme';
import { useMotion } from '../src/motion';

const MIN_SPLASH_MS = 2600; // the splash stays this long (one full expand and contract); the session check runs at the same time
const HALF_MS = 1200; // time to expand, and again to contract

// The circles, largest first: size (of the largest), smallest scale, colour and start delay. They start small,
// expand to full size and contract again, the inner ones first, so the movement ripples outwards. They never
// grow past full size, so they stay on the screen.
const rings = () => [[1, 0.78, C.s2, 200], [165 / 210, 0.84, C.s3, 100], [120 / 210, 0.92, C.s1, 0]];
function Ring({ size, from, color, delay }) {
  const m = useMotion(), t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (m.level === 'off') return t.setValue(1); // Reduce Motion: still, at full size
    const leg = toValue => Animated.timing(t, { toValue, duration: HALF_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
    const run = Animated.sequence([Animated.delay(delay), Animated.loop(Animated.sequence([leg(1), leg(0)]))]);
    run.start();
    return () => run.stop();
  }, [m.level]);
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [from, 1] });
  return <Animated.View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, transform: [{ scale }] }} />;
}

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
    <View style={{ flex: 1, backgroundColor: C.s1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {rings().map(([k, from, color, delay]) => <Ring key={k} size={d * k} from={from} color={color} delay={delay} />)}
      <Logo />
    </View>
  );
}
