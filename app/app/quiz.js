import React, { useState } from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Screen, H, T } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

const Q = [
  ['How often do you enjoy meeting new people?', 'Occasionally', 'Frequently'],
  ['What setting do you gravitate toward?', 'Calm Spaces', 'Buzzing spaces'],
  ['How do you prefer activities to be organised?', 'Planned', 'Spontaneous'],
  ['How do you usually engage at a table?', 'Listener', 'Yapper'],
  ['What kind of community are you seeking?', 'Close-Knit', 'Expansive'],
  ['What draws you back to a table?', 'Familiar Faces', 'New Energy'],
];
export default function Quiz() {
  const router = useRouter(), [i, setI] = useState(0), [ans, setAns] = useState([]), [done, setDone] = useState(false);
  const { width, height } = useWindowDimensions(), circle = Math.min(420, width - 24, height - 24); // fit small phones
  const pick = async n => {
    const next = [...ans, n]; setAns(next);
    if (i < Q.length - 1) return setI(i + 1);
    setDone(true);
    try { await api('/me', { method: 'PUT', body: { quiz: next, onboarded: true } }); setTimeout(() => router.replace('/(tabs)'), 1800); }
    catch (e) { setDone(false); Alert.alert('Oops', e.message); }
  };
  if (done) return (
    <View style={{ flex: 1, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Svg width={circle} height={circle} style={{ position: 'absolute' }} viewBox="0 0 420 420"><Circle cx="210" cy="210" r="210" fill={C.y300} /><Circle cx="210" cy="210" r="150" fill={C.y100} /></Svg>
      <T color={C.maroon} med>Setting up your table...</T>
    </View>);
  const [q, lo, hi] = Q[i];
  return (
    <Screen scroll={false}><View style={{ flex: 1, gap: 20, paddingTop: 20 }}>
      <H size={44}>6Flames</H><T size={16} style={{ marginTop: 8 }}>{q}</T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T size={11}>{lo}</T><T size={11}>{hi}</T></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 }}>
        {[1, 2, 3, 4, 5].map(n => (
          <Pressable key={n} onPress={() => pick(n)} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.pink,
            backgroundColor: C.p700, alignItems: 'center', justifyContent: 'center' }}><T color={C.pink} size={16}>{n}</T></Pressable>))}
      </View>
      <View style={{ flex: 1 }} />
      {i > 0 && <Pressable onPress={() => { setI(i - 1); setAns(ans.slice(0, -1)); }}><Feather name="corner-up-left" size={22} color={C.y300} /></Pressable>}
    </View></Screen>
  );
}
