import React, { useCallback, useState } from 'react';
import { View, Pressable, Platform } from 'react-native';
import { Alert } from '../../src/alert';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Btn, Panel, CloseBtn, IconBtn } from '../../src/ui';
import { api, fmtDate, fmtTime } from '../../src/api';
import { C, R } from '../../src/theme';
import { useLayout } from '../../src/layout';

const confirm = (msg, yes) => Platform.OS === 'web'
  ? (window.confirm(msg) && yes())
  : Alert.alert('Are you sure?', msg, [{ text: 'No' }, { text: 'Yes', style: 'destructive', onPress: yes }]);

function StopCard({ stop, booked, invited, onPin }) {
  const Row = ({ icon, label, right, done }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.line, paddingHorizontal: 8, paddingVertical: 6 }}>
      <Feather name={icon} size={11} color={C.t1} /><T size={11} style={{ flex: 1, textAlign: 'left' }}>{label}</T>
      <T size={10}>{right}</T><Feather name={done ? 'check' : 'clock'} size={11} color={C.t1} />
    </View>);
  return (
    <View style={{ flex: 1, backgroundColor: C.s1, borderRadius: R.s, padding: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}><T size={10} style={{ textAlign: 'left' }}>{stop.time}</T><H size={17} style={{ textAlign: 'left' }}>{stop.title}</H></View>
        <IconBtn name="map-pin" size={32} bg={C.s2} label="Location" onPress={onPin} />
      </View>
      <View>
        <Row icon="user" label="You" right={booked ? 'Going' : 'Pending'} done={booked} />
        <Row icon="users" label="Your Exclusive Flame" right={`${Math.min(invited, 1)}/1`} done={invited > 0} />
      </View>
    </View>
  );
}

// 04.01-04.05 Event detail with itinerary; booked state shows Cancel Booking, an invited guest sees Leave table.
export default function EventDetail() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [ev, setEv] = useState(null), [tip, setTip] = useState(false), { desktop } = useLayout();
  const load = useCallback(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  useFocusEffect(load);
  if (!ev) return <Screen bg={C.bg}><T color={C.t1}>Loading…</T></Screen>;
  const booked = !!ev.booking, guest = !booked && !!ev.guest, seated = booked || guest, invited = ev.booking?.invited?.length || 0, multi = ev.stops.length > 1;
  const started = !!ev.date && new Date(ev.date) <= new Date(); // no more bookings
  const cancel = () => confirm(guest ? 'Leave this table? Your seat goes back to the table.' : 'Cancel your booking for this table?', async () => {
    try { await api(`/events/${id}/book`, { method: 'DELETE' }); load(); } catch (e) { Alert.alert('Oops', e.message); }
  });
  const invite = () => booked ? router.push('/invite?id=' + id) : Alert.alert('Reserve first', 'Book your seat before inviting your Flames.');
  const head = (<>
    <H size={desktop ? 46 : 30} color={C.t1}>{ev.title}</H>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
      <T size={desktop ? 13 : 11} color={C.t1}>● {fmtDate(ev.date)}</T><T size={desktop ? 13 : 11} color={C.t1}>● {ev.seats}/6 seats left</T>
    </View>
    {multi && <Btn label="6Flames Invites You" icon="arrow-right" secondary onPress={() => router.push('/location?id=' + id)} />}
  </>);
  const itinerary = (
      <Panel title="Itinerary" action={<View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Feather name="map" size={12} color={C.t2} /><T size={10} color={C.t2}>{ev.stops.length} location{multi ? 's' : ''}</T></View>}>
        {tip && (
          <Pressable onPress={() => setTip(false)} style={{ backgroundColor: C.s1, borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 8 }}>
            <T size={11} color={C.t1}>The second location will be revealed when you check in to the first location.</T></Pressable>)}
        {ev.stops.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 54, alignItems: 'center', gap: 6 }}>
              {i === 0 && <T size={9} color={C.t2}>{s.place}</T>}
              <Pressable onPress={() => setTip(true)} hitSlop={11} accessibilityLabel="What's this?" style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.s2, alignItems: 'center', justifyContent: 'center' }}>
                <Feather name="lock" size={11} color={C.t1} /></Pressable>
              {multi && i < ev.stops.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: C.s2 }} />}
            </View>
            <StopCard stop={s} booked={seated} invited={invited} onPin={() => router.push(`/location?id=${id}&stop=${i}`)} />
          </View>))}
      </Panel>);
  const actions = (<>
      {started && !seated ? <T color={C.t1}>This table has already started.</T> : ev.seats < 1 && !seated && <T color={C.t1}>No seats left.</T>}
      {seated ? (
        <View style={{ gap: 12 }}>
        <Btn label="Open table chat" icon="message-circle" style={{ alignSelf: 'stretch' }} onPress={() => router.push('/pod/' + id)} />
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
          <Btn label={guest ? 'Leave table' : 'Cancel Booking'} secondary onPress={cancel} />
          {booked && <Btn label="Invite" icon="user-plus" secondary onPress={invite} />}
        </View>
        </View>
      ) : started ? null : multi ? (
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
          <IconBtn name="x" size={44} label="Not for me" onPress={() => router.push('/decline?id=' + id)} />
          <Btn label="Invite" icon="user-plus" secondary style={{ minWidth: 0 }} onPress={invite} />
          <Btn label="Yes" light style={{ minWidth: 0 }} onPress={() => router.push('/reserve?id=' + id)} disabled={ev.seats < 1} />
        </View>
      ) : <Btn label="Join Event" light onPress={() => router.push('/reserve?id=' + id)} disabled={ev.seats < 1} />}
  </>);
  return (
    <Screen bg={C.bg} wide><View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconBtn name="chevron-down" size={32} label="Back" onPress={() => router.back()} />
        <CloseBtn onPress={() => router.back()} />
      </View>
      {desktop ? (
        // Desktop: details and actions on the left, itinerary on the right.
        <View style={{ flexDirection: 'row', gap: 48, alignItems: 'flex-start', marginTop: 24 }}>
          <View style={{ flex: 1, gap: 22, paddingTop: 24 }}>{head}{actions}</View>
          <View style={{ flex: 1.2 }}>{itinerary}</View>
        </View>
      ) : (<>{head}{itinerary}{actions}</>)}
    </View></Screen>
  );
}
