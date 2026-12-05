import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Chip, BackBtn } from '../src/ui';
import { api } from '../src/api';
import { ACTIVITY_SUGGESTIONS } from '../src/data';
import { C, F, R } from '../src/theme';

// 09.05 / 09.06 Add activities you enjoy with a friend.
export default function Activities() {
  const router = useRouter(), { uid } = useLocalSearchParams();
  const [name, setName] = useState(''), [list, setList] = useState([]), [text, setText] = useState(''), [shift, setShift] = useState(0);
  useEffect(() => {
    api('/flames').then(l => { const f = l.find(x => x.user._id === uid); if (f) { setName(f.user.name.split(' ')[0]); setList(f.activities); } });
  }, [uid]);
  const add = a => { const v = a.trim().toLowerCase(); if (v && !list.includes(v)) setList([...list, v]); setText(''); };
  const save = async () => {
    try { await api('/flames/' + uid, { method: 'PUT', body: { activities: list } }); router.back(); } catch (e) { Alert.alert('Oops', e.message); }
  };
  const sugg = [...ACTIVITY_SUGGESTIONS.slice(shift), ...ACTIVITY_SUGGESTIONS.slice(0, shift)].filter(s => !list.includes(s) && s.includes(text.toLowerCase())).slice(0, 5);
  return (
    <Screen><View style={{ flex: 1, gap: 14 }}>
      <BackBtn onPress={() => router.back()} />
      <H size={26} style={{ textAlign: 'left' }}>What activities do you enjoy doing with {name}?</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {list.map(a => <Chip key={a} label={a} onRemove={() => setList(list.filter(x => x !== a))} />)}
        <TextInput value={text} onChangeText={setText} onSubmitEditing={() => add(text)} placeholder="Add more" placeholderTextColor={C.t3}
          style={{ minWidth: 100, height: 30, borderRadius: 15, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, color: C.t1, fontFamily: F.body, fontSize: 12, outlineStyle: 'none' }} />
      </View>
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.s, backgroundColor: C.s2, padding: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T size={12} med color={C.t1} style={{ flex: 1, textAlign: 'left' }}>Suggestions</T>
          <Pressable onPress={() => setShift((shift + 2) % ACTIVITY_SUGGESTIONS.length)} accessibilityLabel="More suggestions"><Feather name="refresh-cw" size={14} color={C.t1} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{sugg.map(s => <Chip key={s} label={s} onPress={() => add(s)} />)}</View>
      </View>
      <View style={{ flex: 1, minHeight: 30 }} />
      <Pressable onPress={save} hitSlop={4} accessibilityLabel="Save activities" style={{ alignSelf: 'flex-end', width: 48, height: 36, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="check" size={18} color={C.accentInk} /></Pressable>
    </View></Screen>
  );
}
