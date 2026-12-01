import React from 'react';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, IconBtn } from './ui';
import { photoUrl } from './api';
import { C } from './theme';

// The round button top-right that opens Settings: your photo when you have one, else the person icon.
export default function MeButton({ me, size = 32 }) {
  const router = useRouter();
  if (!me?.photoV) return <IconBtn name="user" size={size} label="Settings" onPress={() => router.push('/settings')} />;
  return (
    <Pressable onPress={() => router.push('/settings')} accessibilityLabel="Settings" style={{ borderRadius: size / 2, borderWidth: 2, borderColor: C.maroon }}>
      <Avatar uri={photoUrl(me)} name={me.name || 'Me'} size={size - 4} />
    </Pressable>
  );
}
