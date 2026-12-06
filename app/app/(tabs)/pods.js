import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Screen, H, T, Btn, SecH, Grid } from '../../src/ui';
import { Stripe } from '../../src/EventCard';
import { TableViz } from '../../src/TableViz';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C, R } from '../../src/theme';
import { useLayout } from '../../src/layout';
import { Press, Enter } from '../../src/motion';

const opensWhen = d => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// One row per table you have (or had) a seat at: title, when, how many are seated, the last message.
function PodRow({ pod, onPress }) {
  const { event: ev, last } = pod;
  return (
    <Press onPress={onPress} scaleTo={0.98} style={({ hovered, pressed }) => ({ backgroundColor: hovered || pressed ? C.s2 : C.s1, borderRadius: R.m, overflow: 'hidden',
      paddingVertical: 12, paddingRight: 16, paddingLeft: 20, flexDirection: 'row', gap: 12, alignItems: 'center' })}>
      <Stripe id={ev._id} />
      <View style={{ flex: 1, gap: 4 }}>
        <H size={20} style={{ textAlign: 'left' }} numberOfLines={1}>{ev.title}</H>
        <T size={14} color={C.t2} style={{ textAlign: 'left' }} numberOfLines={1}>{fmtDate(ev.date)}, {fmtTime(ev.date)} · {ev.area}</T>
        <T size={14} color={last ? C.t1 : C.t3} style={{ textAlign: 'left' }} numberOfLines={1}>
          {pod.chatOpen === false ? `Chat opens ${opensWhen(pod.opensAt)}` : last ? (last.system ? last.text : `${last.name}: ${last.text}`) : 'Say hi'}
        </T>
      </View>
      <View style={{ alignItems: 'center', gap: 2 }}>
        {pod.members ? <TableViz members={pod.members} capacity={pod.capacity} me={pod.me} size={72} /> : <T size={16} med>{pod.people}</T>}
        <T size={12} color={C.t3}>{pod.people} at the table</T>
      </View>
    </Press>);
}

// Pods: every table becomes a group chat. Chat before the night, plan the rematch after.
export default function Pods() {
  const router = useRouter(), { desktop } = useLayout();
  const [pods, setPods] = useState(null);
  useFocusEffect(useCallback(() => { api('/pods').then(setPods).catch(() => setPods([])); }, []));
  const open = p => router.push('/pod/' + p.event._id);
  const up = (pods || []).filter(p => p.status === 'seated' && !p.past);
  const past = (pods || []).filter(p => p.status === 'seated' && p.past);
  const left = (pods || []).filter(p => p.status === 'left');
  // One entrance per section once its rows have loaded; rows inside it don't stagger (this tab is opened often).
  const section = (title, list, note) => list.length ? (
    <Enter style={{ gap: 8 }}>
      <SecH note={note}>{title}</SecH>
      <Grid cols={desktop ? 2 : 1} gap={8}>{list.map(p => <PodRow key={p.event._id} pod={p} onPress={() => open(p)} />)}</Grid>
    </Enter>) : null;
  return (
    <Screen wide><View style={{ gap: 4 }}>
      <H size={32} style={{ textAlign: 'left', marginTop: 8 }}>Pods</H>
      <T size={14} color={C.t2} style={{ textAlign: 'left', marginBottom: 8 }}>Every table becomes a pod. Chat before the night, plan the rematch after.</T>
      {section('Coming up', up)}
      {section('Past tables', past)}
      {section('Tables you left', left, 'Read only')}
      {pods && !pods.length && (
        <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 16, gap: 12, alignItems: 'flex-start', marginTop: 12 }}>
          <T size={14} color={C.t2} style={{ textAlign: 'left' }}>Save a seat at any table and its pod shows up here, with everyone seated alongside you.</T>
          <Btn label="Find a table" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/')} />
        </View>)}
    </View></Screen>
  );
}
