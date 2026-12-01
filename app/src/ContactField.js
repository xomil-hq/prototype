import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from './alert';
import { T, Field, LockedField, FieldError } from './ui';
import { api } from './api';
import { emailError, phoneError, phoneDigits, toPhone } from './validate';
import { C, R } from './theme';

// Phone or email on the profile. A verified one is read-only (it's how the person logs in).
// An unverified one can be typed in, then confirmed with a code sent to it; once confirmed it's locked.
const toValue = (kind, raw) => (kind === 'email' ? raw.trim().toLowerCase() : toPhone(raw));

const VIA = { sms: 'by SMS', whatsapp: 'on WhatsApp', email: 'by email' };

export default function ContactField({ kind, value, verified, onVerified, style, hintColor = C.p700 }) {
  const [text, setText] = useState(kind === 'phone' ? phoneDigits(value) : value || ''), [sent, setSent] = useState(''), [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);
  const error = kind === 'phone' ? phoneError(text) : emailError(text);
  const [dev, setDev] = useState(''), [busy, setBusy] = useState(false), [via, setVia] = useState('');
  const what = kind === 'email' ? 'email' : 'phone number';
  if (verified) return <LockedField value={value} hint={`Verified. You can log in with this ${what}.`} style={style} hintColor={hintColor} />;

  // First send goes by SMS for phones; "Resend" asks for WhatsApp in case the SMS didn't arrive.
  const send = async resend => {
    const v = resend ? sent : toValue(kind, text);
    setBusy(true);
    try {
      const r = await api('/me/contact/otp', { method: 'POST', body: { value: v, ...(resend && kind === 'phone' && { channel: 'whatsapp' }) } });
      setSent(v); setVia(r.sentVia || ''); setDev(r.devOtp || ''); setCode('');
    } catch (e) { Alert.alert('Could not send the code', e.message); } finally { setBusy(false); }
  };
  const confirm = async () => {
    setBusy(true);
    try { const me = await api('/me/contact/verify', { method: 'POST', body: { value: sent, code } }); setSent(''); onVerified?.(me); }
    catch (e) { Alert.alert('Could not verify', e.message); setCode(''); } finally { setBusy(false); }
  };
  const Small = ({ label, onPress, disabled }) => (
    <Pressable onPress={onPress} disabled={disabled} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center',
      backgroundColor: C.y300, opacity: disabled ? 0.5 : 1 }}>
      <T size={12} med color={C.maroon}>{label}</T>
    </Pressable>);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Field value={text} onChangeText={t => { setText(kind === 'phone' ? t.replace(/\D/g, '').slice(0, 10) : t); setSent(''); }}
            onBlur={() => setTouched(true)} editable={!busy} maxLength={kind === 'phone' ? 10 : 100}
            keyboardType={kind === 'email' ? 'email-address' : 'phone-pad'} autoCapitalize="none"
            placeholder={kind === 'email' ? 'you@gmail.com' : '10-digit mobile number'} style={style} />
        </View>
        {!sent && <Small label="Verify" onPress={() => send(false)} disabled={busy || !!error} />}
      </View>
      {!sent && <FieldError msg={touched && text ? error : ''} color={hintColor === C.p700 ? C.p700 : C.pink} />}
      {sent ? (
        <View style={{ gap: 6, padding: 10, borderRadius: R.s, backgroundColor: C.maroon }}>
          <T size={11} color={C.y100} style={{ textAlign: 'left' }}>Enter the 4-digit code we sent {VIA[via] ? VIA[via] + ' ' : ''}to {sent}.</T>
          {dev ? <T size={11} style={{ textAlign: 'left' }}>Dev mode: your code is {dev}</T> : null}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Field value={code} onChangeText={v => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="••••"
                autoComplete="one-time-code" style={{ textAlign: 'center', letterSpacing: 8 }} />
            </View>
            <Small label="Confirm" onPress={confirm} disabled={busy || code.length < 4} />
          </View>
          <Pressable onPress={() => send(true)} disabled={busy}><T size={11} color={C.pink} style={{ textAlign: 'left', textDecorationLine: 'underline' }}>
            {kind === 'phone' ? "Didn't get it? Resend on WhatsApp" : 'Resend code'}</T></Pressable>
        </View>
      ) : <T size={11} color={hintColor} style={{ textAlign: 'left' }}>{value ? 'Not verified yet. Tap Verify to confirm it with a code.' : `Add your ${what} and confirm it with a code.`}</T>}
    </View>
  );
}
