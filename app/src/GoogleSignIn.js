import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import { FontAwesome } from '@expo/vector-icons';
import { T } from './ui';
import { Press } from './motion';
import { C, R } from './theme';

// OAuth client ids from Google Cloud Console (APIs & Services > Credentials), one per platform.
// The button only shows on a platform whose id is set. The backend must list the same ids in GOOGLE_CLIENT_IDS.
const IDS = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
};
export const googleConfigured = !!Platform.select({ web: IDS.webClientId, ios: IDS.iosClientId, android: IDS.androidClientId });

// "Continue with Google": opens Google's sign-in, then hands the ID token to `onToken`.
// Render it only when `googleConfigured` (the hook throws without a client id for this platform).
export default function GoogleSignIn({ onToken, onError, disabled }) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(IDS);
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!response) return;
    setWaiting(false);
    if (response.type === 'success' && response.params?.id_token) onToken(response.params.id_token);
    else if (response.type === 'error') onError?.(response.error?.message || 'Google sign-in failed. Try again.');
  }, [response]);
  const off = disabled || !request || waiting;
  return (
    <Press onPress={() => { setWaiting(true); promptAsync().catch(() => setWaiting(false)); }} disabled={off}
      accessibilityRole="button" accessibilityLabel="Continue with Google"
      style={({ hovered }) => ({ alignSelf: 'stretch', height: 48, borderRadius: R.s, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: hovered && !off ? C.s3 : C.s2, opacity: off ? 0.6 : 1 })}>
      <FontAwesome name="google" size={18} color={C.t1} />
      <T size={16} med>Continue with Google</T>
    </Press>
  );
}

// "or" divider between the code login and Google.
export const OrLine = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T size={12} color={C.t3}>or</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
  </View>
);
