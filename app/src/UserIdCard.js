import React, { useState } from 'react';
import { View, Pressable, Share, Platform } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { H, T } from './ui';
import { C, R } from './theme';

// Shows "Your 6Flames ID" with Copy and Share, so friends can add you by it.
export default function UserIdCard({ userId, dark = true }) {
  const [copied, setCopied] = useState(false);
  if (!userId) return null;
  const fg = dark ? C.y300 : C.maroon;
  const copy = async () => { await Clipboard.setStringAsync(userId); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const share = () => {
    const message = `Add me on 6Flames: my ID is ${userId}`;
    if (Platform.OS === 'web') return navigator.share ? navigator.share({ text: message }).catch(() => {}) : copy();
    Share.share({ message });
  };
  const Btn = ({ icon, label, onPress }) => (
    <Pressable onPress={onPress} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, borderWidth: 1, borderColor: fg }}>
      <Feather name={icon} size={12} color={fg} /><T size={11} color={fg}>{label}</T>
    </Pressable>);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.s, backgroundColor: dark ? C.maroon : C.y100 }}>
      <View style={{ flex: 1 }}>
        <T size={11} color={dark ? C.p50 : C.p700} style={{ textAlign: 'left' }}>Your 6Flames ID</T>
        <H size={20} color={fg} style={{ textAlign: 'left', letterSpacing: 2 }} selectable>{userId}</H>
      </View>
      <Btn icon={copied ? 'check' : 'copy'} label={copied ? 'Copied' : 'Copy'} onPress={copy} />
      <Btn icon="share-2" label="Share" onPress={share} />
    </View>
  );
}
