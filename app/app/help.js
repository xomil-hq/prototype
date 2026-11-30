import React, { useState } from 'react';
import { View, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Field, MenuList, TitleBar } from '../src/ui';
import { HELP_TOPICS, SUPPORT_EMAIL } from '../src/data';
import { C, R } from '../src/theme';

const Label = ({ children }) => <T size={12} color={C.maroon} style={{ textAlign: 'left' }}>{children}</T>;
const mail = subject => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`);

// 10.04 Help and Support.
export default function Help() {
  const router = useRouter(), [q, setQ] = useState('');
  const topics = HELP_TOPICS.filter(([t, s]) => (t + s).toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen bg={C.y300}><View style={{ gap: 12 }}>
      <TitleBar title="Help & Support" onClose={() => router.back()} />
      <T size={12} color={C.maroon} style={{ textAlign: 'left' }}>Find answers, report issues, or reach our team when you need a hand.</T>
      <View style={{ justifyContent: 'center' }}>
        <Feather name="search" size={14} color={C.p700} style={{ position: 'absolute', left: 14, zIndex: 1 }} />
        <Field value={q} onChangeText={setQ} placeholder="Search help topics, FAQs, or safety guides..." style={{ backgroundColor: C.y100, borderColor: C.y100, color: C.p700, paddingLeft: 36, borderRadius: 8 }} />
      </View>
      <Label>Common help topics</Label>
      <MenuList items={topics.map(([t, s]) => [t, () => mail('Help: ' + t), s])} />
      <Label>Contact support</Label>
      <MenuList items={[[SUPPORT_EMAIL, () => mail('Support request'), 'Available during business hours']]} />
      <Label>Safety & reporting</Label>
      <MenuList items={[
        ['Report a concern', () => mail('Report a concern'), 'Flag suspicious activity or harassment'],
        ['Community guidelines', () => router.push('/legal/guidelines'), 'Review safety rules and moderation policies'],
      ]} />
      <Label>Support status</Label>
      <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 14, gap: 12 }}>
        {[['Response time', 'Most replies arrive within 24 hours', '24h'], ['Live chat', 'Available Mon–Fri, 9:00 AM–6:00 PM', 'Open']].map(([t, s, b]) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}><H size={13} style={{ textAlign: 'left' }}>{t}</H><T size={11} style={{ textAlign: 'left' }}>{s}</T></View>
            <View style={{ backgroundColor: C.p700, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}><T size={9}>{b}</T></View>
          </View>))}
      </View>
      <Btn label="Talk to support" textColor={C.y300} style={{ backgroundColor: C.maroon, alignSelf: 'stretch' }} onPress={() => mail('Talk to support')} />
    </View></Screen>
  );
}
