import React, { useEffect, useState } from 'react';
import { View, Pressable, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen, H, T, Btn, Card } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

const Row = ({ a, b, bold }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T size={14} med={bold} style={{ textAlign: 'left' }}>{a}</T><T size={14} med={bold}>{b}</T></View>);
export default function Reserve() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [ev, setEv] = useState(null), [step, setStep] = useState(1), [method, setMethod] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  if (!ev) return <Screen><T>Loading…</T></Screen>;
  const pay = async () => {
    setBusy(true);
    try { await api(`/events/${id}/book`, { method: 'POST', body: { method } }); router.replace('/confirmed?id=' + id); }
    catch (e) { Alert.alert('Booking failed', e.message); } finally { setBusy(false); }
  };
  const Summary = () => (
    <Card style={{ gap: 10 }}><Row a="Reservation fee" b={`₹${ev.price}`} /><Row a="First-time discount" b="₹0.00" />
      <View style={{ height: 1, backgroundColor: C.pink, opacity: 0.5 }} /><Row bold a="Total due today" b={`₹${ev.price}`} /></Card>);
  return (
    <Screen><View style={{ gap: 16 }}>
      {step === 1 ? (<>
        <H size={30} color={C.y300}>Reserve your spot at the table</H><Summary />
        <T size={14} style={{ textAlign: 'left' }}>This reservation includes one table at the second location - which covers access to a cocktail drink on arrival.</T>
        <Btn label="Reserve" onPress={() => setStep(2)} /></>) : (<>
        <H size={28} color={C.y300}>{ev.title}</H>
        <Card style={{ gap: 14 }}><T med style={{ textAlign: 'left' }}>Payment Method</T>
          {['Credit/ Debit Card', 'UPI'].map(m => (
            <Pressable key={m} onPress={() => setMethod(m)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.y300, alignItems: 'center', justifyContent: 'center' }}>
                {method === m && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.y300 }} />}</View><T size={14}>{m}</T></Pressable>))}</Card>
        <Summary />
        <T size={11}>Demo checkout: no real payment is taken.</T>
        <Btn label="Pay" onPress={pay} disabled={!method || busy} /></>)}
    </View></Screen>
  );
}
