import React from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, TitleBar } from '../src/ui';
import { C, R } from '../src/theme';

function Method({ icon, title, sub, steps }) {
  return (
    <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.p700, alignItems: 'center', justifyContent: 'center' }}><Feather name={icon} size={14} color={C.y100} /></View>
        <View style={{ flex: 1 }}><H size={16} style={{ textAlign: 'left' }}>{title}</H><T size={10} style={{ textAlign: 'left' }}>{sub}</T></View>
      </View>
      {steps.map(s => <View key={s} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Feather name="check-circle" size={12} color={C.y300} /><T size={11}>{s}</T></View>)}
      <Pressable onPress={() => Alert.alert('Coming soon', `${title} verification will open here once the verification partner is connected.`)}
        style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(255,167,189,0.3)', paddingTop: 8 }}>
        <T size={12} med style={{ flex: 1, textAlign: 'left' }}>Select Method</T><Feather name="arrow-right" size={14} color={C.y300} />
      </Pressable>
    </View>
  );
}

// 10.03 Identity Verification.
export default function Verification() {
  const router = useRouter();
  return (
    <Screen bg={C.y300}><View style={{ gap: 14 }}>
      <TitleBar title="Verification" onBack={() => router.back()} />
      <T size={12} color={C.maroon}>Choose a method to prove you're the person behind this account. We use bank-grade encryption to keep your data safe.</T>
      <Method icon="file-text" title="Government ID" sub="Aadhaar, Passport, or Driver's License"
        steps={['Upload both sides of your ID', 'Ensure all details are clearly visible', 'Verification typically takes 2-3 minutes']} />
      <Method icon="camera" title="Pose Verification" sub="Replicate the pose shown on screen"
        steps={['Look directly at the camera', 'Ensure your face is fully visible', 'Follow the on-screen instructions']} />
      <View style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 14, gap: 6, alignItems: 'center' }}>
        <Feather name="shield" size={16} color={C.y300} />
        <T size={12} med color={C.y100}>Privacy & Security</T>
        <T size={11}>Your documents are encrypted and deleted immediately after verification. We never share your biometric data on our servers.</T>
      </View>
    </View></Screen>
  );
}
