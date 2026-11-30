import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Card, BackBtn, Check } from '../src/ui';
import { api } from '../src/api';
import { GIFT_CARDS } from '../src/data';
import { useStore, setStore } from '../src/store';
import { C } from '../src/theme';

const OFF = { drink10: 0.1, meal20: 0.2 };
const Row = ({ a, b, bold }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T size={13} med={bold} style={{ textAlign: 'left' }}>{a}</T><T size={13} med={bold}>{b}</T></View>);
const Radio = ({ on }) => (
  <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.y300, alignItems: 'center', justifyContent: 'center' }}>
    {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.y300 }} />}</View>);

// 06.01 Summary -> 06.02 Details & Payment (06.03 details, 06.04/05 gift card) -> 06.06 confirmation.
export default function Reserve() {
  const router = useRouter(), { id } = useLocalSearchParams(), { giftCard } = useStore();
  const [ev, setEv] = useState(null), [me, setMe] = useState({}), [step, setStep] = useState(1);
  const [method, setMethod] = useState(''), [save, setSave] = useState(false), [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => {
    api('/events/' + id).then(setEv).catch(() => router.back());
    api('/me').then(m => { setMe(m); setSave(!!m.saveInfo); }).catch(() => {});
  }, [id]));
  if (!ev) return <Screen><T>Loading…</T></Screen>;
  const gift = GIFT_CARDS.find(g => g.id === giftCard);
  const discount = Math.round(ev.price * (OFF[giftCard] || 0));
  const total = ev.price - discount;
  const pay = async () => {
    setBusy(true);
    try {
      if (save !== !!me.saveInfo) await api('/me', { method: 'PUT', body: { saveInfo: save } });
      await api(`/events/${id}/book`, { method: 'POST', body: { method, giftCard } });
      setStore({ giftCard: null });
      router.replace('/confirmed?id=' + id);
    } catch (e) { Alert.alert('Booking failed', e.message); } finally { setBusy(false); }
  };
  const Summary = ({ title }) => (
    <Card style={{ gap: 10 }}>
      {title && <T size={12} style={{ textAlign: 'left' }}>{title}</T>}
      <Row a="Reservation fee" b={`₹${ev.price}`} /><Row a="First-time discount" b="₹0.00" />
      {gift && <Row a={gift.title} b={discount ? `-₹${discount}` : 'Free item'} />}
      <View style={{ height: 1, backgroundColor: C.pink, opacity: 0.5 }} /><Row bold a="Total due today" b={`₹${total}`} />
    </Card>);
  if (step === 1) return (
    <Screen><View style={{ gap: 16 }}>
      <H size={28} color={C.y300}>Reserve your spot at the table</H>
      <Card style={{ gap: 10 }}>
        <T size={12} style={{ textAlign: 'left' }}>Your reservation</T>
        <Row a="Reservation fee" b={`₹${ev.price}`} /><Row a="First-time discount" b="₹0.00" />
        <View style={{ height: 1, backgroundColor: C.pink, opacity: 0.5 }} /><Row bold a="Total due today" b={`₹${ev.price}`} />
        <T size={12} style={{ textAlign: 'left' }}>This reservation includes one table at the second location - which covers access to a cocktail drink on arrival.</T>
      </Card>
      <Btn label="Reserve" onPress={() => setStep(2)} />
      <T size={10}>By continuing you agree to this one-time reservation charge.</T>
    </View></Screen>);
  return (
    <Screen><View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <BackBtn onPress={() => setStep(1)} /><H size={24} color={C.y300} style={{ textAlign: 'left', flex: 1 }}>{ev.title}</H>
      </View>
      <Card onPress={() => router.push('/details')} style={{ gap: 8 }}>
        <T size={12} style={{ textAlign: 'left' }}>Your details</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Feather name="phone" size={13} color={C.y300} />
          <T size={13} style={{ flex: 1, textAlign: 'left' }}>{[me.name, me.phone || me.email].filter(Boolean).join(', ') || 'Add your details'}</T>
          <Feather name="chevron-right" size={16} color={C.y300} />
        </View>
      </Card>
      <Card style={{ gap: 12 }}><T size={12} style={{ textAlign: 'left' }}>Payment Method</T>
        {[['Credit/ Debit Card', 'credit-card'], ['UPI', 'zap']].map(([m, icon]) => (
          <Pressable key={m} onPress={() => setMethod(m)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Radio on={method === m} /><Feather name={icon} size={13} color={C.y300} /><T size={13}>{m}</T>
          </Pressable>))}
      </Card>
      <Summary title="Order Summary" />
      <Card onPress={() => router.push('/giftcards?pick=1')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T size={13} med color={C.y100} style={{ textAlign: 'left' }}>{gift ? 'Gift card applied' : 'Apply gift card'}</T>
          <T size={12} style={{ textAlign: 'left' }}>{gift ? gift.title : 'Use your saved gift card to lower your order total.'}</T>
        </View>
        <Feather name="chevron-right" size={16} color={C.y300} />
      </Card>
      <Card onPress={() => setSave(!save)} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Check on={save} /><T size={13}>Save my info for faster checkout</T></View>
        <T size={12} style={{ textAlign: 'left', paddingLeft: 30 }}>Pay faster at 6Flames and thousands of businesses.</T>
      </Card>
      <T size={10}>Demo checkout: no real payment is taken.</T>
      <Btn label="Pay" onPress={pay} disabled={!method || busy} />
    </View></Screen>
  );
}
