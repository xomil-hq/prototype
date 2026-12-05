import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand';
import { BodoniModa_500Medium } from '@expo-google-fonts/bodoni-moda';
import { InstrumentSans_400Regular, InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans';
import { C, V } from '../src/theme';
import { DesignProvider, useDesign } from '../src/motion';

export default function Root() {
  const [ok] = useFonts({ Shrikhand_400Regular, BodoniModa_500Medium, InstrumentSans_400Regular, InstrumentSans_600SemiBold });
  if (!ok) return null;
  return <SafeAreaProvider><DesignProvider><Room /></DesignProvider></SafeAreaProvider>;
}

// Re-keyed when the design variation changes, so every screen re-renders with the new colours and type.
function Room() {
  const { id } = useDesign();
  return (
    <>
      <StatusBar style={V.bar} />
      <Stack key={id} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }} />
    </>
  );
}
