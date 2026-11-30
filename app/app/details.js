import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, H, T, Btn, Field, BackBtn, LockedField } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

const Label = ({ children }) => <T size={12} style={{ textAlign: 'left' }}>{children}</T>;
const SIGN_IN_HINT = "You sign in with this, so it can't be changed. Contact support if you need to update it.";

// 06.03 Update Details.
export default function Details() {
  const router = useRouter();
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [busy, setBusy] = useState(false), [locked, setLocked] = useState(false);
  const [loginWith, setLoginWith] = useState(''); // the contact used to sign in is locked
  useEffect(() => { api('/me').then(m => { setName(m.name || ''); setPhone(m.phone || ''); setEmail(m.email || ''); setLocked(!!m.name); setLoginWith(m.loginWith || ''); }).catch(() => {}); }, []);
  const save = async () => {
    setBusy(true);
    const body = { ...(!locked && { name: name.trim() }) };
    if (loginWith !== 'phone') body.phone = phone.trim();
    if (loginWith !== 'email') body.email = email.trim().toLowerCase();
    try { await api('/me', { method: 'PUT', body }); router.back(); }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  const field = { borderRadius: 8, textAlign: 'left' };
  return (
    <Screen><View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 }}>
        <BackBtn onPress={() => router.back()} /><H size={26} color={C.y300} style={{ textAlign: 'left' }}>Update Details</H>
      </View>
      <Label>Your name*</Label>
      {locked ? <LockedField value={name} hint="Your name can't be changed after sign-up. Contact support if it's wrong." hintColor={C.p50} style={field} /> : <Field value={name} onChangeText={setName} style={field} />}
      <Label>Your Contact*</Label>
      {loginWith === 'phone' ? <LockedField value={phone} hint={SIGN_IN_HINT} hintColor={C.p50} style={field} />
        : <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={field} />}
      <Label>Your Email ID</Label>
      {loginWith === 'email' ? <LockedField value={email} hint={SIGN_IN_HINT} hintColor={C.p50} style={field} />
        : <Field value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={field} />}
      <Btn label="Save" onPress={save} disabled={busy || !name.trim() || !phone.trim()} style={{ marginTop: 16 }} />
    </View></Screen>
  );
}
