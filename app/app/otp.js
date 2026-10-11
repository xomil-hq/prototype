import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen, Logo, T, Btn, Field } from '../src/ui';
import { api, setToken } from '../src/api';

export default function Otp() {
  const router = useRouter(), { id, dev } = useLocalSearchParams();
  const [code, setCode] = useState('');
  const go = async () => {
    try {
      const r = await api('/auth/verify', { method: 'POST', body: { id, code } });
      await setToken(r.token);
      router.replace(r.user.onboarded ? '/(tabs)' : '/profile-setup');
    } catch (e) { Alert.alert('Invalid code', e.message); }
  };
  return (
    <Screen><View style={{ gap: 24, paddingTop: 40 }}>
      <Logo /><T>Confirm OTP</T>
      <Field value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={4} placeholder="••••" style={{ textAlign: 'center', letterSpacing: 12, fontSize: 22, alignSelf: 'center', width: 200 }} />
      {dev ? <T size={11}>Dev mode: your code is {dev}</T> : null}
      <Btn icon="arrow-right" onPress={go} disabled={code.length < 4} />
    </View></Screen>
  );
}
