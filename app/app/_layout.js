import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Caprasimo_400Regular } from '@expo-google-fonts/caprasimo';
import { BeVietnamPro_400Regular, BeVietnamPro_500Medium } from '@expo-google-fonts/be-vietnam-pro';
import { C } from '../src/theme';

export default function Root() {
  const [ok] = useFonts({ Caprasimo_400Regular, BeVietnamPro_400Regular, BeVietnamPro_500Medium });
  if (!ok) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.maroon }, animation: 'fade' }} />
    </SafeAreaProvider>
  );
}
