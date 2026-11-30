import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Card } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

const WHY = ['Already have plans', 'Out of town', 'Time', 'Day', 'Distance', 'Location', 'Itinerary', 'Price', 'Other…'];
const ICON = { 'Already have plans': 'calendar', 'Out of town': 'send', Time: 'clock', Day: 'sun', Distance: 'truck', Location: 'map-pin', Itinerary: 'file-text', Price: 'tag' };
export default function Decline() {
  const router = useRouter(), { id } = useLocalSearchParams(), [sel, setSel] = useState([]);
  const toggle = w => setSel(s => (s.includes(w) ? s.filter(x => x !== w) : [...s, w]));
  const go = async () => {
    try { await api(`/events/${id}/decline`, { method: 'POST', body: { reasons: sel } }); router.dismissAll(); router.replace('/(tabs)'); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  return (
    <Screen><View style={{ gap: 14 }}>
      <H size={30} color={C.y300}>Why was this not for you?</H><T color={C.y100}>This helps us curate better invites for you.</T>
      <Card style={{ gap: 14 }}>{WHY.map(w => (
        <Pressable key={w} onPress={() => toggle(w)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: C.y300, backgroundColor: sel.includes(w) ? C.y300 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {sel.includes(w) && <Feather name="check" size={14} color={C.maroon} />}</View>
          {ICON[w] && <Feather name={ICON[w]} size={14} color={C.y300} />}<T size={14}>{w}</T></Pressable>))}</Card>
      <Btn label="RSVP no" onPress={go} />
    </View></Screen>
  );
}
