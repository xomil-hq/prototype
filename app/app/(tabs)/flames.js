import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../../src/alert';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Panel, MenuList, Avatar, Field, IconBtn, BackBtn } from '../../src/ui';
import TabHeader from '../../src/TabHeader';
import { api } from '../../src/api';
import { C } from '../../src/theme';
import { useLayout } from '../../src/layout';

const Person = ({ name, onPress, add, desktop }) => (
  <Pressable onPress={onPress} style={{ width: desktop ? '12.5%' : '25%', alignItems: 'center', gap: 4, paddingVertical: 6 }}>
    {add ? <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: C.maroon, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name="plus" size={16} color={C.maroon} /></View> : <Avatar name={name} />}
    <T size={10} color={C.maroon} numberOfLines={1}>{add ? 'Add' : name}</T>
  </Pressable>);

// 09.01 Your Flames, 09.02 Friends, 09.03 Search people.
export default function Flames() {
  const router = useRouter(), { desktop } = useLayout();
  const [view, setView] = useState('menu'), [flames, setFlames] = useState([]), [people, setPeople] = useState([]);
  const [q, setQ] = useState(''), [search, setSearch] = useState(false);
  const load = useCallback(() => {
    api('/flames').then(setFlames).catch(() => {});
    api('/people').then(setPeople).catch(() => {});
  }, []);
  useFocusEffect(load);
  const add = async p => {
    try { await api('/flames', { method: 'POST', body: { uid: p._id } }); load(); setView('friends'); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  const match = n => n.toLowerCase().includes(q.toLowerCase());
  const others = people.filter(p => !flames.some(f => f.user._id === p._id) && match(p.name));

  let body;
  if (view === 'menu') body = (
    <Panel title="Your Flames"><MenuList items={[['Friends', () => setView('friends')], ['Collections', () => router.push('/rewards')]]} /></Panel>);
  else if (view === 'friends') body = (
    <Panel title="Your Flames" action={search
      ? <View style={{ flex: 1, marginLeft: 12 }}><Field value={q} onChangeText={setQ} placeholder="Search people..." autoFocus style={{ height: 30, fontSize: 12, backgroundColor: C.p700 }} /></View>
      : <IconBtn name="search" size={26} label="Search people" onPress={() => setSearch(true)} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><BackBtn bg={C.maroon} onPress={() => { setView('menu'); setSearch(false); setQ(''); }} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {flames.filter(f => match(f.user.name)).map(f => <Person desktop={desktop} key={f.user._id} name={f.user.name} onPress={() => router.push('/friend?uid=' + f.user._id)} />)}
        <Person desktop={desktop} add onPress={() => setView('add')} />
      </View>
      {!flames.length && <T size={12} color={C.p700}>Add people you've met at a table to Your Flames.</T>}
    </Panel>);
  else body = (
    <Panel title="Met on 6Flames">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><BackBtn bg={C.maroon} onPress={() => setView('friends')} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{others.map(p => <Person desktop={desktop} key={p._id} name={p.name} onPress={() => add(p)} />)}</View>
      {!others.length && <T size={12} color={C.p700}>Everyone you've met is already in Your Flames.</T>}
      <T size={10} color={C.p700}>Tap someone to add them to Your Flames.</T>
    </Panel>);
  return <Screen bg={C.y300} wide><View style={{ gap: desktop ? 24 : 14 }}><TabHeader />{body}</View></Screen>;
}
