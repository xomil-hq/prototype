import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useFocusEffect } from 'expo-router';
import { Screen, H, T, Panel, Avatar, IconBtn, TitleBar } from '../src/ui';
import { api, photoUrl } from '../src/api';
import { C, R } from '../src/theme';

// 10.06 Friend Requests (demo: people you've met who aren't in Your Flames yet).
export default function Requests() {
  const router = useRouter(), [list, setList] = useState([]), [hidden, setHidden] = useState([]);
  useFocusEffect(useCallback(() => {
    Promise.all([api('/people'), api('/flames')]).then(([p, f]) => setList(p.filter(x => !f.some(y => y.user._id === x._id)).slice(0, 3))).catch(() => {});
  }, []));
  const accept = async p => {
    try { await api('/flames', { method: 'POST', body: { uid: p._id } }); setHidden(h => [...h, p._id]); } catch (e) { Alert.alert('Oops', e.message); }
  };
  const shown = list.filter(p => !hidden.includes(p._id));
  return (
    <Screen bg={C.y300}><View style={{ gap: 18 }}>
      <TitleBar title={'Friend\nRequest'} onClose={() => router.back()} />
      <Panel>
        {shown.map(p => (
          <View key={p._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.maroon, borderRadius: R.s, padding: 10 }}>
            <Avatar name={p.name} size={32} uri={photoUrl(p)} /><H size={14} style={{ flex: 1, textAlign: 'left' }}>{p.name}</H>
            <IconBtn name="x" size={24} bg={C.y300} color={C.maroon} label={'Decline ' + p.name} onPress={() => setHidden(h => [...h, p._id])} />
            <IconBtn name="check" size={24} bg={C.y300} color={C.maroon} label={'Accept ' + p.name} onPress={() => accept(p)} />
          </View>))}
        {!shown.length && <T color={C.p700}>No pending friend requests.</T>}
      </Panel>
    </View></Screen>
  );
}
