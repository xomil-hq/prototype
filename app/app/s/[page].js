import React, { useEffect, useState } from 'react';
import { View, Pressable, Linking, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Card, Field, Sheet } from '../../src/ui';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C } from '../../src/theme';

const LEGAL = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'Your trust matters to us. This policy explains what 6Flames collects, why we use it, and the choices you have.',
    sections: [
      ['Information you provide', [
        'Your name, phone number or email address, date of birth, profile details, quiz answers, preferences, and any information you choose to add.',
        'Reservation details, guest information, payment status, event attendance, and messages or support requests you send us.'
      ]],
      ['How we use information', [
        'To create and secure your account, verify sign-in requests, and provide the 6Flames experience.',
        'To recommend compatible dinners, manage invitations and reservations, send event reminders, and improve our matching and products.',
        'To prevent fraud, protect our community, respond to support requests, and meet legal obligations.'
      ]],
      ['Sharing and retention', [
        'We do not sell your personal information. We share only what is needed to operate an event, such as reservation details with the venue or information required to facilitate a dinner.',
        'We keep information only for as long as it is needed for the purposes above, legal requirements, dispute resolution, and platform safety.'
      ]],
      ['Your choices', [
        'You can update profile information from Settings, control notification permissions on your device, or ask us to access, correct, or delete your information.',
        'Contact support@6flames.app for privacy requests or questions. We may need to verify your identity before completing a request.'
      ]]
    ]
  },
  terms: {
    title: 'Terms and Conditions',
    intro: 'By creating an account or using 6Flames, you agree to these terms. If you do not agree, please do not use the service.',
    sections: [
      ['Using 6Flames', [
        'You must provide accurate information, keep your account secure, and be old enough to participate in the events available in your location.',
        'Your account is personal. Do not impersonate another person, share access, or use 6Flames for unlawful, misleading, or commercial activity without permission.'
      ]],
      ['Dinners and reservations', [
        'Event details, availability, venue information, and fees are shown in the app and may change before confirmation.',
        'A reservation is confirmed only when the app shows confirmation. You are responsible for arriving on time and following venue rules.',
        'You must cancel according to the cancellation terms shown for the reservation. Repeated no-shows may affect future invitations.'
      ]],
      ['Safety and conduct', [
        'Treat guests, hosts, venues, and 6Flames staff with respect. Harassment, discrimination, threats, fraud, and unsafe conduct are not allowed.',
        '6Flames introduces people; it does not guarantee a particular match, outcome, or personal connection. Use your judgment and meet in public event settings.'
      ]],
      ['Our service', [
        'We may update, pause, or discontinue features to maintain and improve the service. We will make reasonable efforts to communicate material changes.',
        'These terms do not limit rights that cannot legally be limited. Questions about these terms can be sent to support@6flames.app.'
      ]]
    ]
  },
  guidelines: {
    title: 'Community Guidelines',
    intro: '6Flames is built for intentional, welcoming connections. Help us make every table feel safe and inclusive.',
    sections: [
      ['Be respectful', [
        'Listen generously, respect different backgrounds and opinions, and give people room to participate at their own pace.',
        'No harassment, hate speech, bullying, discrimination, unwanted sexual attention, or personal attacks.'
      ]],
      ['Be safe', [
        'Meet through the confirmed event details, use your best judgment, and tell the host or venue staff if something feels unsafe.',
        'Do not threaten, stalk, dox, pressure, or exploit another person. Do not bring weapons or illegal substances to an event.'
      ]],
      ['Be honest', [
        'Use your real identity and current information. Do not create fake accounts, manipulate invitations, or misrepresent a reservation.',
        'Respect privacy: do not photograph, record, or share another guest’s personal information without their permission.'
      ]],
      ['Report a concern', [
        'If a situation needs immediate help, contact local emergency services first. For platform concerns, contact support@6flames.app with the event and people involved.',
        'We review reports carefully and may warn, restrict, or remove accounts that violate these guidelines.'
      ]]
    ]
  },
  refund: {
    title: 'Refund and Cancellation Policy',
    intro: 'We want reservation terms to be clear before you confirm. The specific cancellation window and fee shown at checkout apply to your booking.',
    sections: [
      ['Before you confirm', [
        'Review the event date, time, venue, reservation fee, and cancellation terms on the booking screen before paying.',
        'A booking is not complete until payment succeeds and the app displays a confirmation.'
      ]],
      ['Cancelling a reservation', [
        'Open the reservation or contact support as soon as possible if you can no longer attend.',
        'Refund eligibility depends on the cancellation window shown for that event. Cancellations outside the eligible window may be non-refundable because the venue and table are prepared in advance.',
        'If an event is cancelled or materially changed by 6Flames or the venue, we will communicate the available refund or alternative options.'
      ]],
      ['Refund timing', [
        'Approved refunds are sent to the original payment method. Your bank or payment provider may take additional business days to show the credit.',
        'If a refund is missing after the period provided by your payment provider, contact support@6flames.app with your booking details.'
      ]],
      ['Questions and exceptions', [
        'Contact support before making a dispute with your payment provider so we can investigate. We consider exceptional circumstances case by case where possible.'
      ]]
    ]
  }
};
const TITLES = { profile: 'Profile', notifications: 'Notifications', help: 'Help & Support', legal: 'Legal', ...Object.fromEntries(Object.entries(LEGAL).map(([k, v]) => [k, v.title])) };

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

      {page === 'legal' && <Card dark style={{ gap: 16 }}>
        <T style={{ textAlign: 'left' }}>Review the policies that keep your account, reservations, and community clear and safe.</T>
        {Object.entries(LEGAL).map(([k, v]) => <Item key={k} label={v.title} onPress={() => router.push('/s/' + k)} />)}
      </Card>}
      {LEGAL[page] && <View style={{ gap: 14 }}>
        <Sheet>
          <T color={C.p700} size={15} style={{ textAlign: 'left', lineHeight: 23 }}>{LEGAL[page].intro}</T>
        </Sheet>
        {LEGAL[page].sections.map(([heading, paragraphs]) => (
          <Card key={heading} dark style={{ gap: 10 }}>
            <H size={21} style={{ textAlign: 'left' }}>{heading}</H>
            {paragraphs.map(paragraph => <T key={paragraph} style={{ textAlign: 'left', lineHeight: 22 }}>{paragraph}</T>)}
          </Card>
        ))}
        <T color={C.maroon} size={12} style={{ textAlign: 'left' }}>Last updated: October 2026 · Contact support@6flames.app with questions.</T>
      </View>}
    </View></Screen>
  );
}
