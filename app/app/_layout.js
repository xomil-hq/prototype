import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand';
import { BodoniModa_500Medium } from '@expo-google-fonts/bodoni-moda';
import { InstrumentSans_400Regular, InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans';
import { C } from '../src/theme';

export default function Root() {
  const [ok] = useFonts({ Shrikhand_400Regular, BodoniModa_500Medium, InstrumentSans_400Regular, InstrumentSans_600SemiBold });
  if (!ok) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }} />
    </SafeAreaProvider>
  );
}
