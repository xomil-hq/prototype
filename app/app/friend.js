import React, { useCallback, useState } from 'react';
import { View, Platform } from 'react-native';
import { Alert } from '../src/alert';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Screen, H, T, Btn, Avatar, Toggle, Chip, IconBtn, CloseBtn, VerifiedTag } from '../src/ui';
import { api, photoUrl } from '../src/api';
import { C, R } from '../src/theme';

const Box = ({ children }) => <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.s, backgroundColor: C.s2, padding: 12, gap: 10 }}>{children}</View>;
const short = id => ({ drink10: '10% OFF Drink', meal20: '20% OFF Meal', matcha: 'Free Matcha' }[id] || id);

// 09.04 / 09.07 / 09.10 Friend profile.
export default function Friend() {
  const router = useRouter(), { uid } = useLocalSearchParams(), [f, setF] = useState(null);
  const load = useCallback(() => {
    api('/flames').then(list => { const x = list.find(y => y.user._id === uid); x ? setF(x) : router.back(); }).catch(() => router.back());
  }, [uid]);
  useFocusEffect(load);
  if (!f) return <Screen><T>Loading…</T></Screen>;
  const name = f.user.name, first = name.split(' ')[0];
  const update = async patch => { setF({ ...f, ...patch }); await api('/flames/' + uid, { method: 'PUT', body: patch }).catch(e => Alert.alert('Oops', e.message)); };
  const remove = async () => {
    const go = async () => { await api('/flames/' + uid, { method: 'DELETE' }); router.back(); };
    Platform.OS === 'web' ? window.confirm(`Remove ${name} from Your Flames?`) && go()
      : Alert.alert('Remove?', `Remove ${name} from Your Flames?`, [{ text: 'Cancel' }, { text: 'Remove', style: 'destructive', onPress: go }]);
  };
  const Line = ({ label, onAdd, items, onRemove }) => (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size={12} style={{ flex: 1, textAlign: 'left' }}>{label}</T>
        <IconBtn name="plus" size={32} bg={C.bg} color={C.t1} label={'Add ' + label} onPress={onAdd} />
      </View>
      {items.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{items.map(x => <Chip key={x} label={x} onRemove={() => onRemove(x)} />)}</View>}
    </View>);
  const Bound = ({ title, sub, value, k }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1 }}><T size={12} med color={C.t1} style={{ textAlign: 'left' }}>{title}</T><T size={10} style={{ textAlign: 'left' }}>{sub}</T></View>
      <Toggle value={value} onChange={v => update({ [k]: v })} />
    </View>);
  return (
    <Screen><View style={{ gap: 14 }}>
      <View style={{ alignItems: 'flex-end' }}><CloseBtn bg={C.bg} color={C.t1} onPress={() => router.back()} /></View>
      <View style={{ alignItems: 'center', gap: 6 }}><Avatar name={name} size={64} uri={photoUrl(f.user)} verified={!!f.user.verifiedAt} /><H size={16} color={C.t1}>{name}</H>
        {f.user.verifiedAt ? <VerifiedTag size={11} /> : null}
        {f.user.userId ? <T size={11} color={C.t2} selectable>6Flames ID {f.user.userId}</T> : null}</View>
      <T size={12} style={{ textAlign: 'left' }}>Shared with {first}</T>
      <Box>
        <Line label="Activities" items={f.activities} onAdd={() => router.push('/activities?uid=' + uid)}
          onRemove={x => update({ activities: f.activities.filter(a => a !== x) })} />
        <Line label="Gifts" items={f.gifts.map(short)} onAdd={() => router.push('/gift?uid=' + uid)}
          onRemove={x => update({ gifts: f.gifts.filter(g => short(g) !== x) })} />
      </Box>
      <T size={12} style={{ textAlign: 'left' }}>Personal Boundaries</T>
      <Box>
        <Bound title="Mute activity" k="muted" value={f.muted} sub={`Hide ${first}'s RSVPs and new experience alerts.`} />
        <Bound title={`Block ${first}`} k="blocked" value={f.blocked} sub="You won't be placed in the same experience again." />
      </Box>
      <Btn label="Remove from Your Flames" onPress={remove} style={{ marginTop: 6 }} />
    </View></Screen>
  );
}
