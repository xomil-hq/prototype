import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Panel, Field, TitleBar, LockedField, FieldError } from '../src/ui';
import ContactField from '../src/ContactField';
import UserIdCard from '../src/UserIdCard';
import { api } from '../src/api';
import { dobError, formatDob } from '../src/validate';
import { C } from '../src/theme';

const Label = ({ children }) => <T size={12} color={C.maroon} style={{ textAlign: 'left' }}>{children}</T>;
const dark = { backgroundColor: C.maroon, borderColor: C.maroon, borderRadius: 8 };

// 10.02 Profile. The name is fixed after sign-up; a phone/email is locked once verified with a code.
export default function Profile() {
  const router = useRouter();
  const [me, setMe] = useState(null), [name, setName] = useState(''), [birthday, setBirthday] = useState(''), [busy, setBusy] = useState(false);
  const load = m => { setMe(m); setName(m.name || ''); setBirthday(m.birthday || ''); };
  useEffect(() => { api('/me').then(load).catch(() => {}); }, []);
  const nameLocked = !!me?.name;
  const dobErr = dobError(birthday);
  const ok = name.trim() && !dobErr;
  const go = async () => {
    setBusy(true);
    try { await api('/me', { method: 'PUT', body: { birthday, ...(!nameLocked && { name }) } }); router.push('/verification'); }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <TitleBar title="Profile" onClose={() => router.back()} />
      <Panel style={{ gap: 8 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <H size={34} color={C.y100}>{(name || 'S')[0].toUpperCase()}</H>
            <View style={{ position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: C.y100, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="camera" size={11} color={C.maroon} /></View>
          </View>
          <H size={18} color={C.maroon}>{name.split(' ')[0] || 'You'}</H>
          <T size={12} color={C.maroon}>Verify your profile</T>
          <T size={12} color={C.p700}>Complete your details to keep your account secure and trusted.</T>
        </View>
        <UserIdCard userId={me?.userId} />
        <Label>Your name*</Label>
        {nameLocked ? <LockedField value={name} hint="Your name can't be changed after sign-up. Contact support if it's wrong." style={dark} />
          : <Field value={name} onChangeText={setName} maxLength={60} style={dark} />}
        {me && <>
          <Label>Phone Number</Label>
          <ContactField key={'p' + me.phone + me.phoneVerified} kind="phone" value={me.phone} verified={me.phoneVerified} onVerified={load} style={dark} />
          <Label>Email ID</Label>
          <ContactField key={'e' + me.email + me.emailVerified} kind="email" value={me.email} verified={me.emailVerified} onVerified={load} style={dark} />
        </>}
        <Label>Date of Birth*</Label>
        <Field value={birthday} onChangeText={v => setBirthday(formatDob(v))} keyboardType="number-pad" maxLength={10} placeholder="YYYY-MM-DD" style={dark} />
        <FieldError msg={birthday ? dobErr : ''} color={C.p700} />
      </Panel>
      <Btn label="Start Verification" icon="arrow-right" textColor={C.y300} style={{ backgroundColor: C.maroon }} disabled={!ok || busy} onPress={go} />
    </View></Screen>
  );
}
