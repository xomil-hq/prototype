import React, { useEffect, useState } from 'react';
import { View, Pressable, Linking, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Card, Field, Sheet } from '../../src/ui';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C } from '../../src/theme';

// Placeholder legal copy: replace with text reviewed by your lawyer.
const LEGAL = {
  privacy: ['Privacy Policy', 'We collect the details you share (name, contact, birthday, quiz answers) to match you with compatible people and places. We never sell or share this data.'],
  terms: ['Terms and Conditions', 'By using 6Flames you agree to attend events respectfully, provide accurate information, and follow the Community Guidelines.'],
  guidelines: ['Community Guidelines', 'Be kind and respectful. No harassment, discrimination or unsafe behaviour. Report concerns through Help & Support.'],
  refund: ['Refund and Cancellation Policy', 'Reservation fees are one-time charges. Cancellation and refund terms will be listed here.'],
};
const TITLES = { profile: 'Profile', notifications: 'Notifications', help: 'Help & Support', legal: 'Legal', ...Object.fromEntries(Object.entries(LEGAL).map(([k, v]) => [k, v[0]])) };

const Item = ({ label, sub, onPress }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <View style={{ flex: 1 }}><H size={16} style={{ textAlign: 'left' }}>{label}</H>{sub ? <T size={13} style={{ textAlign: 'left' }}>{sub}</T> : null}</View>
    <Feather name="chevron-right" size={16} color={C.y300} /></Pressable>);

export default function SettingsPage() {
  const router = useRouter(), { page } = useLocalSearchParams();
  const [me, setMe] = useState({}), [bookings, setBookings] = useState([]), [name, setName] = useState(''), [birthday, setBirthday] = useState('');
  useEffect(() => {
    api('/me').then(m => { setMe(m); setName(m.name || ''); setBirthday(m.birthday || ''); }).catch(() => {});
    if (page === 'notifications') api('/bookings').then(setBookings).catch(() => {});
  }, [page]);
  const save = async () => {
    try { setMe(await api('/me', { method: 'PUT', body: { name, birthday } })); Alert.alert('Saved'); } catch (e) { Alert.alert('Oops', e.message); }
  };
  const upcoming = bookings.filter(b => b.status === 'confirmed' && b.event && new Date(b.event.date) > new Date());
  const L = (n, k) => <Item key={k} label={n} onPress={() => router.push('/s/' + k)} />;
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <H size={34} color={C.maroon} style={{ textAlign: 'left', flex: 1 }}>{TITLES[page] || 'Settings'}</H>
        <Pressable onPress={() => router.back()} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="x" size={16} color={C.y300} /></Pressable></View>

      {page === 'profile' && <Sheet><View style={{ gap: 12 }}>
        <T color={C.p700} style={{ textAlign: 'left' }}>Your name*</T><Field value={name} onChangeText={setName} />
        <T color={C.p700} style={{ textAlign: 'left' }}>Phone Number</T><Field value={me.phone || ''} editable={false} />
        <T color={C.p700} style={{ textAlign: 'left' }}>Email ID</T><Field value={me.email || ''} editable={false} />
        <T color={C.p700} style={{ textAlign: 'left' }}>Date of Birth*</T><Field value={birthday} onChangeText={setBirthday} placeholder="YYYY-MM-DD" />
        <Btn label="Save" onPress={save} style={{ backgroundColor: C.maroon }} /></View></Sheet>}

      {page === 'notifications' && (upcoming.length ? upcoming.map(b => (
        <Card key={b._id} dark style={{ gap: 8 }}><T size={12} style={{ textAlign: 'left' }}>Event Reminder</T>
          <H size={24} style={{ textAlign: 'left' }}>{b.event.title}</H>
          <T style={{ textAlign: 'left' }}>🗓 {fmtDate(b.event.date)} · {fmtTime(b.event.date)}</T><T style={{ textAlign: 'left' }}>📍 {b.event.area}</T></Card>))
        : <Sheet><T color={C.p700}>No notifications yet.</T></Sheet>)}

      {page === 'help' && <>
        <Card dark style={{ gap: 14 }}>
          {['Profile: update email, password, and profile settings', 'Events & reminders: manage RSVPs, reminders, and event details', 'Safety & reporting: report concerns, block users, or review community rules'].map(x => <T key={x} style={{ textAlign: 'left' }}>{x}</T>)}</Card>
        <T color={C.maroon} style={{ textAlign: 'left' }}>Most replies arrive within 24 hours.</T>
        <Btn label="Talk to support" onPress={() => Linking.openURL('mailto:support@6flames.app')} style={{ backgroundColor: C.maroon }} /></>}

      {page === 'legal' && <Card dark style={{ gap: 16 }}>{Object.entries(LEGAL).map(([k, v]) => <Item key={k} label={v[0]} onPress={() => router.push('/s/' + k)} />)}</Card>}
      {LEGAL[page] && <Sheet><T color={C.p700} size={15} style={{ textAlign: 'left' }}>{LEGAL[page][1]}</T></Sheet>}
    </View></Screen>
  );
}
