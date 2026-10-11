import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, H, T, Btn } from '../src/ui';
import { api } from '../src/api';

const STEPS = [
  'To curate intentional connections, 6Flames take time to understand your Personality and interests.\n\nTake a short quiz to find your place at the table.',
  'The data you share is used to enhance your real life experiences by matching you with people you will get along with and the places you will love.\n\n6Flames never sell or share any of the data.',
  "By continuing, you agree to 6Flames' Privacy Policy. We encourage you to review it to understand how your data is used.",
];
export default function Welcome() {
  const router = useRouter(), [i, setI] = useState(0), [name, setName] = useState('');
  useEffect(() => { api('/me').then(m => setName((m.name || '').split(' ')[0])).catch(() => {}); }, []);
  return (
    <Screen><View style={{ gap: 40, paddingTop: 60, alignItems: 'center' }}>
      <H size={56}>{`Hello\n${name}!`}</H>
      <T size={14} style={{ textAlign: 'left', alignSelf: 'stretch' }}>{STEPS[i]}</T>
      <Btn icon="arrow-right" onPress={() => (i < 2 ? setI(i + 1) : router.replace('/quiz'))} />
    </View></Screen>
  );
}
