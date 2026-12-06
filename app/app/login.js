import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, Logo, T, Btn, Field, FieldError } from '../src/ui';
import { api, setToken } from '../src/api';
import GoogleSignIn, { googleConfigured, OrLine } from '../src/GoogleSignIn';
import { emailError, phoneError, toPhone } from '../src/validate';
import { C } from '../src/theme';

export default function Login() {
  const router = useRouter();
  // Email first: phone codes (SMS/WhatsApp) need an upgraded Twilio account.
  const [mode, setMode] = useState('email'), [val, setVal] = useState(''), [busy, setBusy] = useState(false), [touched, setTouched] = useState(false);
  const error = mode === 'phone' ? phoneError(val) : emailError(val);
  const go = async () => {
    setTouched(true);
    if (error) return;
    const id = mode === 'phone' ? toPhone(val) : val.trim().toLowerCase();
    setBusy(true);
    try { const r = await api('/auth/otp', { method: 'POST', body: { id } }); router.push({ pathname: '/otp', params: { id, dev: r.devOtp || '', via: r.sentVia || '' } }); }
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
  const Tab = ({ m, icon }) => (
    <Pressable onPress={() => { setMode(m); setVal(''); setTouched(false); }} hitSlop={7} accessibilityRole="tab" accessibilityLabel={'Log in with ' + m} accessibilityState={{ selected: mode === m }} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: mode === m ? C.t2 : 'transparent' }}><Feather name={icon} size={16} color={C.t1} /></Pressable>
  );
  return (
    <Screen><View style={{ gap: 24, paddingTop: 40 }}>
      <Logo /><T>Enter your phone number/ email id to get started.</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 60 }}><Tab m="email" icon="mail" /><Tab m="phone" icon="phone" /></View>
      <View style={{ gap: 6 }}>
        {mode === 'phone' ? (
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
      </View>
      <Btn icon="arrow-right" onPress={go} disabled={busy || !!error} />
      {googleConfigured && <><OrLine /><GoogleSignIn onToken={google} onError={m => Alert.alert('Could not sign in with Google', m)} disabled={busy} /></>}
    </View></Screen>
  );
}
