import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, Logo, T, Btn, Field } from '../src/ui';
import { api } from '../src/api';
import { C } from '../src/theme';

export default function ProfileSetup() {
  const router = useRouter();
  const [name, setName] = useState(''), [gender, setGender] = useState(''), [birthday, setBirthday] = useState('');
  const go = async () => {
    try { await api('/me', { method: 'PUT', body: { name, gender, birthday } }); router.replace('/welcome'); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  return (
    <Screen><View style={{ gap: 14, paddingTop: 40 }}>
      <Logo />
      <T>Enter your first and last name</T><Field value={name} onChangeText={setName} />
      <T>Select your gender</T>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
        {['Female', 'Male', 'Other'].map(g => (
          <Pressable key={g} onPress={() => setGender(g)} style={{ paddingHorizontal: 18, height: 40, borderRadius: 20, justifyContent: 'center',
            borderWidth: 1, borderColor: C.pink, backgroundColor: gender === g ? C.y300 : C.p700 }}>
            <T color={gender === g ? C.maroon : C.y300}>{g}</T></Pressable>))}
      </View>
      <T>Enter your birthday</T><Field value={birthday} onChangeText={setBirthday} placeholder="YYYY-MM-DD" />
      <Btn icon="arrow-right" onPress={go} disabled={!name.trim() || !gender || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)} style={{ marginTop: 12 }} />
    </View></Screen>
  );
}
