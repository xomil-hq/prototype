import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../../src/alert';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Panel, MenuList, Avatar, Field, IconBtn, BackBtn } from '../../src/ui';
import TabHeader from '../../src/TabHeader';
import UserIdCard from '../../src/UserIdCard';
import { api, photoUrl } from '../../src/api';
import { C } from '../../src/theme';
import { useLayout } from '../../src/layout';

const Person = ({ name, uri, onPress, add, desktop, verified }) => (
  <Pressable onPress={onPress} style={{ width: desktop ? '12.5%' : '25%', alignItems: 'center', gap: 4, paddingVertical: 6 }}>
    {add ? <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name="plus" size={16} color={C.t1} /></View> : <Avatar name={name} uri={uri} verified={verified} />}
    <T size={10} color={C.t1} numberOfLines={1}>{add ? 'Add' : name}</T>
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
  // Add someone by the 6Flames ID they shared (shown on their Profile).
  const [code, setCode] = useState(''), [adding, setAdding] = useState(false), [me, setMe] = useState(null);
  useFocusEffect(useCallback(() => { api('/me').then(setMe).catch(() => {}); }, []));
  const codeOk = code.replace(/[^a-z0-9]/gi, '').length === 6;
  const addById = async () => {
    setAdding(true);
    try {
      const r = await api('/flames', { method: 'POST', body: { userId: code } });
      setCode(''); load(); setView('friends');
      Alert.alert(r.already ? 'Already in Your Flames' : 'Added', `${r.friend.name} ${r.already ? 'is already' : 'is now'} in Your Flames.`);
    } catch (e) { Alert.alert('Could not add', e.message); } finally { setAdding(false); }
  };
  const match = n => n.toLowerCase().includes(q.toLowerCase());
  const others = people.filter(p => !flames.some(f => f.user._id === p._id) && match(p.name));

  let body;
  if (view === 'menu') body = (
    <Panel title="Your Flames"><MenuList items={[['Friends', () => setView('friends')], ['Collections', () => router.push('/rewards')]]} /></Panel>);
  else if (view === 'friends') body = (
    <Panel title="Your Flames" action={search
      ? <View style={{ flex: 1, marginLeft: 12 }}><Field value={q} onChangeText={setQ} placeholder="Search people..." autoFocus style={{ height: 30, fontSize: 12, backgroundColor: C.s2 }} /></View>
      : <IconBtn name="search" size={32} label="Search people" onPress={() => setSearch(true)} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><BackBtn bg={C.s2} onPress={() => { setView('menu'); setSearch(false); setQ(''); }} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {flames.filter(f => match(f.user.name)).map(f => <Person desktop={desktop} key={f.user._id} name={f.user.name} uri={photoUrl(f.user)} verified={!!f.user.verifiedAt} onPress={() => router.push('/friend?uid=' + f.user._id)} />)}
        <Person desktop={desktop} add onPress={() => setView('add')} />
      </View>
      {!flames.length && <T size={12} color={C.t2}>Add people you've met at a table to Your Flames.</T>}
      <UserIdCard userId={me?.userId} />
    </Panel>);
  else body = (
    <Panel title="Add to Your Flames">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><BackBtn bg={C.s2} onPress={() => setView('friends')} /></View>
      <T size={12} color={C.t2} style={{ textAlign: 'left' }}>Add by 6Flames ID</T>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Field value={code} onChangeText={v => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} onSubmitEditing={() => codeOk && addById()}
            autoCapitalize="characters" autoCorrect={false} maxLength={6} placeholder="e.g. K7M2Q9" style={{ letterSpacing: 3 }} />
        </View>
        <Pressable onPress={addById} disabled={!codeOk || adding} accessibilityLabel="Add by ID"
          style={{ paddingHorizontal: 16, height: 40, borderRadius: 20, justifyContent: 'center', backgroundColor: C.s1, opacity: !codeOk || adding ? 0.5 : 1 }}>
          <T size={13} med>Add</T>
        </Pressable>
      </View>
      <T size={12} color={C.t2} style={{ textAlign: 'left', marginTop: 6 }}>Or pick someone you've met</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{others.map(p => <Person desktop={desktop} key={p._id} name={p.name} uri={photoUrl(p)} onPress={() => add(p)} />)}</View>
      {!others.length && <T size={12} color={C.t2}>Everyone you've met is already in Your Flames.</T>}
      <T size={10} color={C.t2}>Tap someone to add them to Your Flames.</T>
    </Panel>);
  return <Screen bg={C.bg} wide><View style={{ gap: desktop ? 24 : 14 }}><TabHeader />{body}</View></Screen>;
}
