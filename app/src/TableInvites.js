import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Alert } from './alert';
import { T, H, Avatar, Btn, Panel } from './ui';
import { api, photoUrl, fmtDate, fmtTime } from './api';
import { C, R } from './theme';

// Table invites waiting for your answer. Accepting seats you at the table and opens its chat;
// declining gives the seat back. `hideEmpty`: render nothing when there are none (Home).
export default function TableInvites({ hideEmpty }) {
  const router = useRouter(), [list, setList] = useState(null), [busy, setBusy] = useState('');
  const load = useCallback(() => { api('/invites').then(setList).catch(() => setList([])); }, []);
  useFocusEffect(load);
  const answer = async (inv, yes) => {
    setBusy(inv._id);
    try {
      await api(`/invites/${inv._id}/${yes ? 'accept' : 'decline'}`, { method: 'POST' });
      setList(l => l.filter(x => x._id !== inv._id));
      if (yes) router.push('/pod/' + inv.event._id);
    } catch (e) { Alert.alert('Oops', e.message); load(); } finally { setBusy(''); }
  };
  if (!list || (hideEmpty && !list.length)) return null;
  return (
    <Panel title="Table invites">
      {list.map(inv => (
        <View key={inv._id} style={{ backgroundColor: C.s1, borderRadius: R.s, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Avatar name={inv.from.name} uri={photoUrl(inv.from)} verified={!!inv.from.verifiedAt} size={36} />
            <View style={{ flex: 1 }}>
              <T size={13} style={{ textAlign: 'left' }}>{inv.from.name.split(' ')[0]} invited you to their table</T>
              <H size={18} style={{ textAlign: 'left' }}>{inv.event.title}</H>
              <T size={11} color={C.t2} style={{ textAlign: 'left' }}>{fmtDate(inv.event.date)}, {fmtTime(inv.event.date)} · {inv.event.area}</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn label="Decline" secondary disabled={!!busy} onPress={() => answer(inv, false)} style={{ flex: 1, minWidth: 0 }} />
            <Btn label="Accept" icon="check" disabled={!!busy} onPress={() => answer(inv, true)} style={{ flex: 1, minWidth: 0 }} />
          </View>
          <T size={10} color={C.t2} style={{ textAlign: 'left' }}>Your seat is held until you answer. Accepting adds you to the table and its chat.</T>
        </View>))}
      {!list.length && <T color={C.t2}>No table invites right now.</T>}
    </Panel>
  );
}
