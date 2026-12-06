import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen, Logo, T, Btn, Field } from '../src/ui';
import { api, setToken } from '../src/api';
import { C } from '../src/theme';

const RESEND_SECONDS = 30;
// How the code went out, in words: "by SMS", "on WhatsApp", "by email".
const sentText = via => ({ sms: 'by SMS', whatsapp: 'on WhatsApp', email: 'by email' }[via] || '');

export default function Otp() {
  const router = useRouter(), { id, dev, via: firstVia, wa } = useLocalSearchParams();
  const waOnly = wa === '1'; // logged in with WhatsApp: resends stay on WhatsApp
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(RESEND_SECONDS);
  const [devCode, setDevCode] = useState(dev), [via, setVia] = useState(firstVia || '');
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const isPhone = !String(id || '').includes('@');
  const go = async () => {
    setBusy(true);
    try {
      const r = await api('/auth/verify', { method: 'POST', body: { id, code } });
      await setToken(r.token);
      router.replace(r.user.onboarded ? '/(tabs)' : '/profile-setup');
    } catch (e) { Alert.alert('Could not sign in', e.message); setCode(''); } finally { setBusy(false); }
  };
  // For phones, a resend goes to WhatsApp (in case the SMS didn't arrive); it falls back to SMS if needed.
  const resend = async () => {
    try {
      const r = await api('/auth/otp', { method: 'POST', body: { id, ...(isPhone && { channel: 'whatsapp' }), ...(waOnly && { only: true }) } });
      setDevCode(r.devOtp || ''); setVia(r.sentVia || ''); setWait(RESEND_SECONDS); setCode('');
    } catch (e) { Alert.alert('Could not resend', e.message); }
  };
  return (
    <Screen><View style={{ gap: 24, paddingTop: 40 }}>
      <Logo /><T>Confirm OTP</T>
      <T size={12} color={C.t2}>We sent a 4-digit code {sentText(via) || (isPhone ? 'to your phone' : 'to your email')} to {id}.</T>
      <Field value={code} onChangeText={v => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="••••" autoComplete="one-time-code" textContentType="oneTimeCode"
        onSubmitEditing={() => code.length === 4 && go()} style={{ textAlign: 'center', letterSpacing: 12, fontSize: 22, alignSelf: 'center', width: 200 }} />
      {devCode ? <T size={11}>Dev mode: your code is {devCode}</T> : null}
      <Btn icon="arrow-right" onPress={go} disabled={code.length < 4 || busy} />
      <Pressable onPress={resend} disabled={wait > 0} style={{ alignSelf: 'center' }}>
        <T size={12} color={wait > 0 ? C.t2 : C.t1} style={{ textDecorationLine: wait > 0 ? 'none' : 'underline' }}>
          {wait > 0 ? `Didn't get it? Resend in ${wait}s` : isPhone ? 'Resend code on WhatsApp' : 'Resend code'}</T>
      </Pressable>
    </View></Screen>
  );
}
