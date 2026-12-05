import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Segments, Avatar, Chip, Field } from '../src/ui';
import { api, photoUrl } from '../src/api';
import { shareInvite } from '../src/store';
import { C, R } from '../src/theme';

const Row = ({ name, uri, right }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
    <Avatar name={name} uri={uri} size={26} bg={C.s1} /><T size={13} style={{ flex: 1, textAlign: 'left' }}>{name}</T>{right}
  </View>);
const Round = ({ icon, onPress, filled }) => (
  <Pressable onPress={onPress} hitSlop={8} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: filled ? C.accent : C.s1, alignItems: 'center', justifyContent: 'center' }}>
    <Feather name={icon} size={14} color={filled ? C.accentInk : C.t1} /></Pressable>);

// 07.01-07.03 Add Flames to the Table.
export default function Invite() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [tab, setTab] = useState('Contacts'), [ev, setEv] = useState(null), [people, setPeople] = useState([]);
  const [sel, setSel] = useState([]), [q, setQ] = useState(''), [search, setSearch] = useState(false);
  useEffect(() => {
    api('/events/' + id).then(setEv).catch(() => router.back());
    api('/people').then(setPeople).catch(() => {});
  }, [id]);
  if (!ev) return <Screen><T>Loading…</T></Screen>;
  const invited = ev.booking?.invited || [];
  const isInvited = p => invited.some(x => x._id === p._id);
  const full = ev.seats - sel.length < 1;
  const toggle = p => setSel(s => (s.find(x => x._id === p._id) ? s.filter(x => x._id !== p._id) : full ? s : [...s, p]));
  const send = async () => {
    try { await api(`/events/${id}/invite`, { method: 'POST', body: { uids: sel.map(p => p._id) } }); router.replace('/table?id=' + id); }
    catch (e) { Alert.alert('Oops', e.message); }
  };
  const shown = people.filter(p => !isInvited(p) && p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen><View style={{ gap: 16 }}>
      <H size={28} color={C.t1}>Add Flames to the Table</H>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Segments options={['Contacts', 'Met on 6Flames']} value={tab} onChange={setTab} />
        <Pressable onPress={() => { setSearch(!search); setTab('Met on 6Flames'); }} hitSlop={8} accessibilityLabel="Search" style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="search" size={14} color={C.accentInk} /></Pressable>
      </View>
      {tab === 'Contacts' ? (<>
        {invited.length > 0 && <View><T size={12} style={{ textAlign: 'left' }}>Invited</T>
          {invited.map(p => <Row key={p._id} name={p.name} uri={photoUrl(p)} right={<Round icon="check" filled />} />)}</View>}
        <T size={12} style={{ textAlign: 'left' }}>Invite to 6Flames</T>
        <Btn label="Sync your contact" onPress={() => Alert.alert('Not available yet', 'Contact sync is coming soon. Use "Select a contact" to send an invite link.')} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T size={11}>or</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /></View>
        <Btn label="Select a contact" light onPress={() => shareInvite(ev)} />
      </>) : (<>
        {search && <Field value={q} onChangeText={setQ} placeholder="Search people..." />}
        <T size={12} style={{ textAlign: 'left' }}>Contacts on 6Flames</T>
        <View>{shown.map(p => {
          const on = !!sel.find(x => x._id === p._id);
          return <Row key={p._id} name={p.name} uri={photoUrl(p)} right={<Round icon={on ? 'check' : 'plus'} filled={on} onPress={() => toggle(p)} />} />;
        })}</View>
        {full && (
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.s, backgroundColor: C.s2, padding: 16, gap: 6, alignItems: 'center' }}>
            <Feather name="users" size={16} color={C.t1} /><T med color={C.t1}>No seats left</T>
            <T size={12}>This contact list is full. No more seats are available.</T></View>)}
        {sel.length > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.line, borderRadius: R.s, padding: 8, backgroundColor: C.s2 }}>
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{sel.map(p => <Chip key={p._id} label={p.name} onRemove={() => toggle(p)} />)}</View>
            <Round icon="check" filled onPress={send} />
          </View>)}
      </>)}
    </View></Screen>
  );
}
