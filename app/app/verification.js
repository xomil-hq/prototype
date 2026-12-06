import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Pressable, ActivityIndicator, AppState, Platform, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Alert } from '../src/alert';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, TitleBar, Btn, Check, VerifiedTag } from '../src/ui';
import { api } from '../src/api';
import { C, R } from '../src/theme';

// The documents someone can verify with, through DigiLocker. Aadhaar is the default; PAN and driving
// licence are there because Aadhaar can't be made compulsory.
const DOCS = [
  { id: 'aadhaar', title: 'Aadhaar', sub: 'Recommended. Log in to DigiLocker with your Aadhaar number and the OTP sent to your phone.', icon: 'shield' },
  { id: 'pan', title: 'PAN card', sub: 'Don’t want to use Aadhaar? Share your PAN card from DigiLocker instead.', icon: 'credit-card' },
  { id: 'dl', title: 'Driving licence', sub: 'Or share your driving licence from DigiLocker.', icon: 'file-text' },
];
const docName = id => ({ aadhaar: 'Aadhaar', pan: 'PAN card', dl: 'driving licence' }[id] || 'ID');
const POLL_MS = 3000;

const Box = ({ children, style }) => <View style={[{ backgroundColor: C.s1, borderRadius: R.s, padding: 14, gap: 8 }, style]}>{children}</View>;
const Bullet = ({ icon = 'check', children }) => (
  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
    <Feather name={icon} size={12} color={C.t1} style={{ marginTop: 3 }} /><T size={12} style={{ flex: 1, textAlign: 'left' }}>{children}</T>
  </View>);

// Opens the DigiLocker link. On the web a tab is opened straight away (inside the tap, so pop-up
// blockers allow it) and pointed at the link once it's ready.
function preOpenTab() { return Platform.OS === 'web' ? window.open('', '_blank') : null; }
async function openLink(url, tab) {
  if (Platform.OS === 'web') { if (tab && !tab.closed) tab.location.href = url; else if (!window.open(url, '_blank')) return false; return true; }
  try { await WebBrowser.openBrowserAsync(url); } catch { await Linking.openURL(url); }
  return true;
}

// 10.03 Identity verification through DigiLocker.
export default function Verification() {
  const router = useRouter();
  const [info, setInfo] = useState(null), [doc, setDoc] = useState('aadhaar'), [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false), [url, setUrl] = useState(''), [error, setError] = useState('');
  const timer = useRef(null);

  const load = useCallback(() => api('/me/verification').then(v => { setInfo(v); setError(''); return v; })
    .catch(e => { setError(e.message); return null; }), []);
  const waiting = !!info && !info.verified && ['pending', 'checking'].includes(info.check?.status);

  // While a check is open, ask the API every few seconds; each call moves it forward.
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    if (!waiting) return;
    timer.current = setInterval(load, POLL_MS);
    const sub = AppState.addEventListener('change', s => s === 'active' && load()); // back from DigiLocker
    return () => { clearInterval(timer.current); sub.remove(); };
  }, [waiting, load]);

  const start = async () => {
    const tab = preOpenTab();
    setBusy(true);
    try {
      const r = await api('/me/verification', { method: 'POST', body: { doc, consent: true } });
      setInfo(r); setUrl(r.url);
      if (!(await openLink(r.url, tab))) Alert.alert('Open DigiLocker', 'Your browser blocked the new tab. Tap “Open DigiLocker” to continue.');
    } catch (e) { tab?.close(); Alert.alert('Couldn’t start verification', e.message); } finally { setBusy(false); }
  };

  if (!info) return (
    <Screen bg={C.bg}><View style={{ gap: 14 }}>
      <TitleBar title="Verification" onBack={() => router.back()} />
      {error ? <T color={C.t2}>{error}</T> : <ActivityIndicator color={C.t1} />}
    </View></Screen>);

  // Verified.
  if (info.verified) return (
    <Screen bg={C.bg}><View style={{ gap: 14 }}>
      <TitleBar title="Verification" onBack={() => router.back()} />
      <Box style={{ alignItems: 'center', paddingVertical: 24 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="check" size={28} color={C.accentInk} /></View>
        <H size={22}>You’re verified</H>
        <VerifiedTag />
        <T size={12} color={C.t2}>Checked with your {docName(info.method)}{info.last4 ? ` ending ${info.last4}` : ''} on {new Date(info.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.</T>
        <T size={12} color={C.t2}>Others see the Verified badge on your profile and at your tables.</T>
      </Box>
      <Box>
        <Bullet icon="lock">We kept only that you’re verified, the method, the date, our partner’s reference and the last 4 characters of your ID. Your name, date of birth, photo and document were deleted right after the check.</Bullet>
      </Box>
    </View></Screen>);

  // Waiting for DigiLocker.
  if (waiting) return (
    <Screen bg={C.bg}><View style={{ gap: 14 }}>
      <TitleBar title="Verification" onBack={() => router.back()} />
      <Box style={{ alignItems: 'center', paddingVertical: 24, gap: 12 }}>
        <ActivityIndicator color={C.t1} />
        <H size={20}>{info.check.status === 'checking' ? 'Checking your ' + docName(info.check.doc) + '…' : 'Waiting for DigiLocker'}</H>
        <T size={12} color={C.t2}>Finish in DigiLocker, then come back here. This page updates by itself.</T>
      </Box>
      {url ? <Btn label="Open DigiLocker" icon="external-link" secondary onPress={() => openLink(url)} /> : null}
      <Pressable onPress={() => { clearInterval(timer.current); setInfo({ ...info, check: null }); setUrl(''); }} style={{ alignSelf: 'center', padding: 8 }}>
        <T size={12} color={C.t2} style={{ textDecorationLine: 'underline' }}>Start over</T></Pressable>
    </View></Screen>);

  // Choose a document and agree.
  const failed = info.check?.status === 'failed' && info.check.reason !== 'Replaced by a newer attempt' ? info.check.reason : '';
  return (
    <Screen bg={C.bg}><View style={{ gap: 14 }}>
      <TitleBar title="Verification" onBack={() => router.back()} />
      <T size={12} color={C.t1}>Verify with DigiLocker, the Government of India’s document app. It takes about a minute, and then others see a Verified badge on your profile and at your tables.</T>
      {info.test ? (
        <Box style={{ borderWidth: 1, borderColor: C.warn }}><T size={12} color={C.warn} style={{ textAlign: 'left' }}>Test mode: DigiLocker is simulated because verification keys aren’t set up. Nothing real is checked.</T></Box>) : null}
      {failed ? (
        <Box style={{ borderWidth: 1, borderColor: C.warn }}>
          <T size={12} med color={C.warn} style={{ textAlign: 'left' }}>Your last attempt didn’t go through</T>
          <T size={12} style={{ textAlign: 'left' }}>{failed}</T>
        </Box>) : null}
      {!info.available ? (
        <Box><T size={12} style={{ textAlign: 'left' }}>ID verification isn’t available yet. Please check back soon.</T></Box>
      ) : (<>
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {DOCS.map(d => {
            const on = doc === d.id;
            return (
              <Pressable key={d.id} onPress={() => setDoc(d.id)} accessibilityRole="radio" accessibilityState={{ checked: on }}
                style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: C.s1, borderRadius: R.s, padding: 12, borderWidth: 1, borderColor: on ? C.t1 : 'transparent' }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.s2, alignItems: 'center', justifyContent: 'center' }}><Feather name={d.icon} size={14} color={C.t1} /></View>
                <View style={{ flex: 1 }}><H size={16} style={{ textAlign: 'left' }}>{d.title}</H><T size={11} style={{ textAlign: 'left' }}>{d.sub}</T></View>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: on ? C.t1 : C.t3, alignItems: 'center', justifyContent: 'center' }}>
                  {on && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.t1 }} />}</View>
              </Pressable>);
          })}
        </View>
        <Box>
          <T size={12} med color={C.t1} style={{ textAlign: 'left' }}>What happens to your data</T>
          <Bullet>DigiLocker shares your name, date of birth and {docName(doc)} number with our verification partner, Cashfree.</Bullet>
          <Bullet>We check that the name matches your profile, the date of birth matches, you’re 18 or older, and the ID isn’t already used on another account.</Bullet>
          <Bullet icon="lock">We keep only: that you’re verified, the method, the date, the partner’s reference and the last 4 characters of your ID. We never store your full Aadhaar number, photo or document.</Bullet>
          <Bullet icon="info">You can withdraw consent at any time by deleting your account in Settings (Digital Personal Data Protection Act, 2023).</Bullet>
          <Pressable onPress={() => router.push('/legal/privacy')}><T size={12} color={C.t1} style={{ textAlign: 'left', textDecorationLine: 'underline' }}>Read the Privacy Policy</T></Pressable>
        </Box>
        <Pressable onPress={() => setAgree(!agree)} accessibilityRole="checkbox" accessibilityState={{ checked: agree }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Check on={agree} />
          <T size={12} style={{ flex: 1, textAlign: 'left' }}>I agree to share my {docName(doc)} details from DigiLocker with 6Flames, only to verify my identity.</T>
        </Pressable>
        <Btn label={busy ? 'Opening DigiLocker…' : 'Continue to DigiLocker'} icon="arrow-right" disabled={!agree || busy} onPress={start} />
      </>)}
    </View></Screen>
  );
}
