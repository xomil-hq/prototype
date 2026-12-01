import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, Logo, T, Btn, Field } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('phone'), [val, setVal] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => {
    const id = mode === 'phone' ? '+91' + val.replace(/\D/g, '') : val;
    setBusy(true);
    try { const r = await api('/auth/otp', { method: 'POST', body: { id } }); router.push({ pathname: '/otp', params: { id, dev: r.devOtp || '', via: r.sentVia || '' } }); }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  const Tab = ({ m, icon }) => (
    <Pressable onPress={() => { setMode(m); setVal(''); }} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: mode === m ? C.y300 : 'transparent' }}><Feather name={icon} size={16} color={C.y300} /></Pressable>
  );
  return (
    <Screen><View style={{ gap: 24, paddingTop: 40 }}>
      <Logo /><T>Enter your phone number/ email id to get started.</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 60 }}><Tab m="phone" icon="phone" /><Tab m="email" icon="mail" /></View>
      <Field value={val} onChangeText={setVal} autoCapitalize="none" keyboardType={mode === 'phone' ? 'phone-pad' : 'email-address'}
        placeholder={mode === 'phone' ? '+91 phone number' : 'you@email.com'} />
      <Btn icon="arrow-right" onPress={go} disabled={busy || !val.trim()} />
    </View></Screen>
  );
}
