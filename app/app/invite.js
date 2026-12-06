import React, { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Segments, Avatar, Chip, Field } from '../src/ui';
import { api, photoUrl } from '../src/api';
import { shareInvite } from '../src/store';
import { C, R } from '../src/theme';

const Row = ({ name, uri, right, verified, note }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
    <Avatar name={name} uri={uri} size={26} bg={C.s1} verified={verified} />
    <View style={{ flex: 1 }}><T size={13} style={{ textAlign: 'left' }}>{name}</T>{note ? <T size={10} color={C.t2} style={{ textAlign: 'left' }}>{note}</T> : null}</View>
    {right}
  </View>);
const Round = ({ icon, onPress, filled }) => (
  <Pressable onPress={onPress} hitSlop={8} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: filled ? C.accent : C.s1, alignItems: 'center', justifyContent: 'center' }}>
    <Feather name={icon} size={14} color={filled ? C.accentInk : C.t1} /></Pressable>);

// 07.01-07.03 Add a Flame to the Table. Each booking can bring ONE person: they join once they accept,
// and their seat is held until they answer. If they decline, or you take the invite back, you can ask someone else.
export default function Invite() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [tab, setTab] = useState('Contacts'), [ev, setEv] = useState(null), [people, setPeople] = useState([]);
  const [sel, setSel] = useState(null), [q, setQ] = useState(''), [search, setSearch] = useState(false), [busy, setBusy] = useState(false);
  const load = () => api('/events/' + id).then(setEv).catch(() => router.back());
  useEffect(() => {
    load();
    api('/people').then(setPeople).catch(() => {});
  }, [id]);
  if (!ev) return <Screen><T>Loading…</T></Screen>;
  const invited = ev.booking?.invited || [], pending = ev.pending || [];
  const guest = invited[0] || pending[0]; // your one invite, when it's in use
  const first = p => p.name.split(' ')[0];
  const isInvited = p => invited.some(x => x._id === p._id) || pending.some(x => x._id === p._id);
  const noSeats = ev.seats < 1;
  // One person at a time: tapping someone else switches the choice.
  const pick = p => setSel(s => (s && s._id === p._id ? null : p));
  const send = async () => {
    if (busy || !sel) return;
    setBusy(true);
    try {
      await api(`/events/${id}/invite`, { method: 'POST', body: { uids: [sel._id] } });
      Alert.alert('Invite sent', `${first(sel)} joins the table once they accept. Their seat is held until then.`);
      router.replace('/table?id=' + id);
    } catch (e) { Alert.alert('Oops', e.message); load(); } finally { setBusy(false); }
  };
  const takeBack = p => Alert.alert('Take back invite', `Cancel your invite to ${p.name}? Their held seat goes back to the table, and you can invite someone else.`, [
    { text: 'Keep', style: 'cancel' },
    { text: 'Cancel invite', style: 'destructive', onPress: async () => {
      try { await api(`/events/${id}/invite/${p._id}`, { method: 'DELETE' }); load(); } catch (e) { Alert.alert('Oops', e.message); }
    } }]);
  const shown = people.filter(p => !isInvited(p) && p.name.toLowerCase().includes(q.toLowerCase()));
  const Note = ({ icon, title, children }) => (
    <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.s, backgroundColor: C.s2, padding: 16, gap: 6, alignItems: 'center' }}>
      <Feather name={icon} size={16} color={C.t1} /><T med color={C.t1}>{title}</T><T size={12}>{children}</T></View>);
  return (
    <Screen><View style={{ gap: 16 }}>
      <H size={28} color={C.t1}>Add a Flame to the Table</H>
      <T size={12} color={C.t2}>You can invite one person to this table. They join once they accept.</T>
      {invited.length > 0 && <View><T size={12} style={{ textAlign: 'left' }}>Your guest has joined</T>
        {invited.map(p => <Row key={p._id} name={p.name} uri={photoUrl(p)} verified={!!p.verifiedAt} right={<Round icon="check" filled />} />)}</View>}
      {pending.length > 0 && <View><T size={12} style={{ textAlign: 'left' }}>Waiting for a reply</T>
        {pending.map(p => <Row key={p._id} name={p.name} uri={photoUrl(p)} verified={!!p.verifiedAt} note="Seat held until they answer"
          right={<Round icon="x" onPress={() => takeBack(p)} />} />)}</View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Segments options={['Contacts', 'Met on 6Flames']} value={tab} onChange={setTab} />
        <Pressable onPress={() => { setSearch(!search); setTab('Met on 6Flames'); }} hitSlop={8} accessibilityLabel="Search" style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="search" size={14} color={C.accentInk} /></Pressable>
      </View>
      {tab === 'Contacts' ? (<>
        <T size={12} style={{ textAlign: 'left' }}>Invite to 6Flames</T>
        <Btn label="Sync your contact" onPress={() => Alert.alert('Not available yet', 'Contact sync is coming soon. Use "Select a contact" to send an invite link.')} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T size={11}>or</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /></View>
        <Btn label="Select a contact" light onPress={() => shareInvite(ev)} />
      </>) : guest ? (
        <Note icon="user-check" title="You’ve used your invite">
          {invited.length ? `${first(guest)} has joined your table. Each booking can bring one person.`
            : `You’ve invited ${first(guest)}. Take that invite back to invite someone else.`}</Note>
      ) : (<>
        {search && <Field value={q} onChangeText={setQ} placeholder="Search people..." />}
        <T size={12} style={{ textAlign: 'left' }}>Contacts on 6Flames · pick one</T>
        <View>{shown.map(p => {
          const on = sel?._id === p._id;
          return <Row key={p._id} name={p.name} uri={photoUrl(p)} verified={!!p.verifiedAt}
            right={noSeats ? null : <Round icon={on ? 'check' : 'plus'} filled={on} onPress={() => pick(p)} />} />;
        })}</View>
        {noSeats && <Note icon="users" title="No seats left">This table is full. No more seats are available.</Note>}
        {sel && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.line, borderRadius: R.s, padding: 8, backgroundColor: C.s2 }}>
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Chip label={sel.name} onRemove={() => setSel(null)} /></View>
            <Round icon={busy ? 'loader' : 'send'} filled onPress={send} />
          </View>)}
      </>)}
    </View></Screen>
  );
}
