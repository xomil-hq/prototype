import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Logo, H, T, Btn } from '../src/ui';
import { C } from '../src/theme';

export default function Intro() {
  const router = useRouter();
  return (
    <Screen><View style={{ gap: 28, paddingTop: 40 }}>
      <Logo />
      <H size={30} color={C.y300}>Find your place at the table.</H>
      <T>An offline-first platform designed to curate intimate, intentional connections. We bring six compatible souls together over dinner.</T>
      <Btn label="Pull Up A Chair" onPress={() => router.push('/login')} />
      <T size={10}>Dinners currently hosting weekly in select cities.</T>
    </View></Screen>
  );
}
