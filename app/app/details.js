import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, H, T, Btn, Field, BackBtn, LockedField } from '../src/ui';
import ContactField from '../src/ContactField';
import { api } from '../src/api';
import { C } from '../src/theme';

const Label = ({ children }) => <T size={12} style={{ textAlign: 'left' }}>{children}</T>;

// 06.03 Update Details. Name fixed after sign-up; phone/email are added by confirming a code, then locked.
export default function Details() {
  const router = useRouter();
  const [me, setMe] = useState(null), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const load = m => { setMe(m); setName(m.name || ''); };
  useEffect(() => { api('/me').then(load).catch(() => {}); }, []);
  const nameLocked = !!me?.name;
  const save = async () => {
    if (nameLocked) return router.back();
    setBusy(true);
    try { await api('/me', { method: 'PUT', body: { name: name.trim() } }); router.back(); }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  const field = { borderRadius: 8, textAlign: 'left' };
  return (
    <Screen><View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 }}>
        <BackBtn onPress={() => router.back()} /><H size={26} color={C.y300} style={{ textAlign: 'left' }}>Update Details</H>
      </View>
      <Label>Your name*</Label>
      {nameLocked ? <LockedField value={name} hint="Your name can't be changed after sign-up. Contact support if it's wrong." hintColor={C.p50} style={field} />
        : <Field value={name} onChangeText={setName} style={field} />}
      {me && <>
        <Label>Your Contact</Label>
        <ContactField key={'p' + me.phone + me.phoneVerified} kind="phone" value={me.phone} verified={me.phoneVerified} onVerified={load} style={field} hintColor={C.p50} />
        <Label>Your Email ID</Label>
        <ContactField key={'e' + me.email + me.emailVerified} kind="email" value={me.email} verified={me.emailVerified} onVerified={load} style={field} hintColor={C.p50} />
      </>}
      <Btn label={nameLocked ? 'Done' : 'Save'} onPress={save} disabled={busy || !name.trim()} style={{ marginTop: 16 }} />
    </View></Screen>
  );
}
