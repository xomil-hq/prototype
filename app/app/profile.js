import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Panel, Field, TitleBar, LockedField } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

const Label = ({ children }) => <T size={12} color={C.maroon} style={{ textAlign: 'left' }}>{children}</T>;
const dark = { backgroundColor: C.maroon, borderColor: C.maroon, borderRadius: 8 };
const SIGN_IN_HINT = "You sign in with this, so it can't be changed. Contact support if you need to update it.";

// 10.02 Profile.
export default function Profile() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', email: '', birthday: '' }), [busy, setBusy] = useState(false), [locked, setLocked] = useState(false);
  const [loginWith, setLoginWith] = useState(''); // 'phone' | 'email': the contact used to sign in is locked
  useEffect(() => { api('/me').then(m => { setF({ name: m.name || '', phone: m.phone || '', email: m.email || '', birthday: m.birthday || '' }); setLocked(!!m.name); setLoginWith(m.loginWith || ''); }).catch(() => {}); }, []);
  const set = k => v => setF({ ...f, [k]: v });
  const ok = f.name.trim() && f.phone.trim() && /^\d{4}-\d{2}-\d{2}$/.test(f.birthday);
  const go = async () => {
    setBusy(true);
    // Locked fields (a saved name, the sign-in contact) aren't sent.
    const body = { birthday: f.birthday, ...(!locked && { name: f.name }) };
    if (loginWith !== 'phone') body.phone = f.phone.trim();
    if (loginWith !== 'email') body.email = f.email.trim().toLowerCase();
    try { await api('/me', { method: 'PUT', body }); router.push('/verification'); }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  return (
    <Screen bg={C.y300}><View style={{ gap: 16 }}>
      <TitleBar title="Profile" onClose={() => router.back()} />
      <Panel style={{ gap: 8 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <H size={34} color={C.y100}>{(f.name || 'S')[0].toUpperCase()}</H>
            <View style={{ position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: C.y100, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="camera" size={11} color={C.maroon} /></View>
          </View>
          <H size={18} color={C.maroon}>{f.name.split(' ')[0] || 'You'}</H>
          <T size={12} color={C.maroon}>Verify your profile</T>
          <T size={12} color={C.p700}>Complete your details to keep your account secure and trusted.</T>
        </View>
        <Label>Your name*</Label>
        {locked ? <LockedField value={f.name} hint="Your name can't be changed after sign-up. Contact support if it's wrong." style={dark} /> : <Field value={f.name} onChangeText={set('name')} style={dark} />}
        <Label>Phone Number*</Label>
        {loginWith === 'phone' ? <LockedField value={f.phone} hint={SIGN_IN_HINT} style={dark} />
          : <Field value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" style={dark} />}
        <Label>Email ID</Label>
        {loginWith === 'email' ? <LockedField value={f.email} hint={SIGN_IN_HINT} style={dark} />
          : <Field value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" style={dark} />}
        <Label>Date of Birth*</Label><Field value={f.birthday} onChangeText={set('birthday')} placeholder="YYYY-MM-DD" style={dark} />
      </Panel>
      <Btn label="Start Verification" icon="arrow-right" textColor={C.y300} style={{ backgroundColor: C.maroon }} disabled={!ok || busy} onPress={go} />
    </View></Screen>
  );
}
