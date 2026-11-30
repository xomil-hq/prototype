import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Panel, CloseBtn } from '../src/ui';
import { InviteCard } from '../src/EventCard';
import { api } from '../src/api';
import { C, R } from '../src/theme';

// 06.06 Booking Confirmation.
export default function Confirmed() {
  const router = useRouter(), { id } = useLocalSearchParams(), [ev, setEv] = useState(null);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => {}); }, [id]);
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-end' }}><CloseBtn onPress={() => router.replace('/(tabs)')} /></View>
      <H size={28} color={C.maroon}>Thank you for booking a table with us!</H>
      <T color={C.p700}>Your reservation has been confirmed</T>
      {ev && <Panel><InviteCard ev={ev} footer={false} badge onPress={() => router.replace('/event/' + id)} /></Panel>}
      <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 18, gap: 8, alignItems: 'center' }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.y300, alignItems: 'center', justifyContent: 'center' }}><Feather name="star" size={13} color={C.maroon} /></View>
        <T color={C.y100} med>You've earned a new sticker!</T>
        <T size={12}>Complete your sticker collection to unlock rewards</T>
      </View>
    </View></Screen>
  );
}
