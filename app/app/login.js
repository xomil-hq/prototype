import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { Screen, Logo, T, Btn, Field, FieldError } from '../src/ui';
import { api, setToken } from '../src/api';
import GoogleSignIn, { googleConfigured, OrLine } from '../src/GoogleSignIn';
import { emailError, phoneError, toPhone } from '../src/validate';
import { C } from '../src/theme';

export default function Login() {
  const router = useRouter();
  // Email first: phone codes (SMS/WhatsApp) need an upgraded Twilio account.
  const [mode, setMode] = useState('email'), [val, setVal] = useState(''), [busy, setBusy] = useState(false), [touched, setTouched] = useState(false);
  const phoneLike = mode === 'phone' || mode === 'whatsapp';
  const error = phoneLike ? phoneError(val) : emailError(val);
  const go = async () => {
    setTouched(true);
    if (error) return;
    const id = phoneLike ? toPhone(val) : val.trim().toLowerCase();
    // WhatsApp login: the code goes on WhatsApp only (no SMS fallback), and so do resends.
    const wa = mode === 'whatsapp';
    setBusy(true);
    try {
      const r = await api('/auth/otp', { method: 'POST', body: { id, ...(wa && { channel: 'whatsapp', only: true }) } });
      router.push({ pathname: '/otp', params: { id, dev: r.devOtp || '', via: r.sentVia || '', ...(wa && { wa: '1' }) } });
    }
    catch (e) { Alert.alert('Oops', e.message); } finally { setBusy(false); }
  };
  // Google: the backend checks the token with Google and signs in (or creates) the account.
  const google = async idToken => {
    setBusy(true);
    try {
      const r = await api('/auth/google', { method: 'POST', body: { idToken } });
      await setToken(r.token);
      router.replace(r.user.onboarded ? '/(tabs)' : '/profile-setup');
    } catch (e) { Alert.alert('Could not sign in with Google', e.message); } finally { setBusy(false); }
  };
  const Tab = ({ m, icon, fa, label }) => (
    <Pressable onPress={() => { if (!(phoneLike && (m === 'phone' || m === 'whatsapp'))) setVal(''); setMode(m); setTouched(false); }} hitSlop={7} accessibilityRole="tab" accessibilityLabel={'Log in with ' + label} accessibilityState={{ selected: mode === m }} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: mode === m ? C.t2 : 'transparent' }}>{fa ? <FontAwesome name={icon} size={17} color={C.t1} /> : <Feather name={icon} size={16} color={C.t1} />}</Pressable>
  );
  return (
    <Screen><View style={{ gap: 24, paddingTop: 40 }}>
      <Logo /><T>Enter your phone number/ email id to get started.</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 48 }}>
        <Tab m="email" icon="mail" label="email" /><Tab m="phone" icon="phone" label="phone (SMS)" /><Tab m="whatsapp" icon="whatsapp" fa label="WhatsApp" />
      </View>
      <View style={{ gap: 6 }}>
        {phoneLike ? (
          <View style={{ justifyContent: 'center' }}>
            <T style={{ position: 'absolute', left: 16, zIndex: 1 }} color={C.t1}>+91</T>
            {/* digits only, 10 max */}
            <Field value={val} onChangeText={v => setVal(v.replace(/\D/g, '').slice(0, 10))} onBlur={() => setTouched(true)} onSubmitEditing={go}
              keyboardType="phone-pad" maxLength={10} placeholder="10-digit mobile number" style={{ paddingLeft: 52 }} />
          </View>
        ) : (
          <Field value={val} onChangeText={setVal} onBlur={() => setTouched(true)} onSubmitEditing={go}
            autoCapitalize="none" keyboardType="email-address" placeholder="you@gmail.com" />
        )}
        <FieldError msg={touched && val ? error : ''} />
        {mode === 'whatsapp' && !(touched && val && error) ? <T size={12} color={C.t2} style={{ textAlign: 'left' }}>We’ll send your code on WhatsApp to this number.</T> : null}
      </View>
      <Btn icon="arrow-right" onPress={go} disabled={busy || !!error} />
      {googleConfigured && <><OrLine /><GoogleSignIn onToken={google} onError={m => Alert.alert('Could not sign in with Google', m)} disabled={busy} /></>}
    </View></Screen>
  );
}
