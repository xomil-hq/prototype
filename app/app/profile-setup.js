import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter } from 'expo-router';
import { Screen, Logo, T, Btn, Field, FieldError } from '../src/ui';
import { api } from '../src/api';
import { dobError, formatDob } from '../src/validate';
import { C } from '../src/theme';

export default function ProfileSetup() {
  const router = useRouter();
  const [name, setName] = useState(''), [gender, setGender] = useState(''), [birthday, setBirthday] = useState(''), [dobTouched, setDobTouched] = useState(false);
  const dobErr = dobError(birthday);
  const go = async () => {
    try { await api('/me', { method: 'PUT', body: { name, gender, birthday } }); router.replace('/welcome'); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  return (
    <Screen><View style={{ gap: 14, paddingTop: 40 }}>
      <Logo />
      <T>Enter your first and last name</T><Field value={name} onChangeText={setName} maxLength={60} />
      <T>Select your gender</T>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
        {['Female', 'Male', 'Other'].map(g => (
          <Pressable key={g} onPress={() => setGender(g)} style={{ paddingHorizontal: 18, height: 40, borderRadius: 20, justifyContent: 'center',
            borderWidth: 1, borderColor: C.pink, backgroundColor: gender === g ? C.y300 : C.p700 }}>
            <T color={gender === g ? C.maroon : C.y300}>{g}</T></Pressable>))}
      </View>
      <T>Enter your birthday</T>
      {/* dashes are added automatically: type 19980501 -> 1998-05-01 */}
      <Field value={birthday} onChangeText={v => setBirthday(formatDob(v))} onBlur={() => setDobTouched(true)}
        keyboardType="number-pad" maxLength={10} placeholder="YYYY-MM-DD" />
      <FieldError msg={(dobTouched || birthday.length === 10) && birthday ? dobErr : ''} />
      <Btn icon="arrow-right" onPress={go} disabled={!name.trim() || !gender || !!dobErr} style={{ marginTop: 12 }} />
    </View></Screen>
  );
}
