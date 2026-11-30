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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,167,189,0.5)', paddingHorizontal: 8, paddingVertical: 6 }}>
      <Feather name={icon} size={11} color={C.y300} /><T size={11} style={{ flex: 1, textAlign: 'left' }}>{label}</T>
      <T size={10}>{right}</T><Feather name={done ? 'check' : 'clock'} size={11} color={C.y300} />
    </View>);
  return (
    <View style={{ flex: 1, backgroundColor: C.maroon, borderRadius: R.s, padding: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}><T size={10} style={{ textAlign: 'left' }}>{stop.time}</T><H size={17} style={{ textAlign: 'left' }}>{stop.title}</H></View>
        <IconBtn name="map-pin" size={26} bg={C.p700} label="Location" onPress={onPin} />
      </View>
      <View>
        <Row icon="user" label="You" right={booked ? 'Going' : 'Pending'} done={booked} />
        <Row icon="users" label="Your Exclusive Flames" right={`${invited}/5`} done={invited > 0} />
      </View>
    </View>
  );
}

// 04.01-04.05 Event detail with itinerary; booked state shows Cancel Booking.
export default function EventDetail() {
  const router = useRouter(), { id } = useLocalSearchParams();
  const [ev, setEv] = useState(null), [tip, setTip] = useState(false), { desktop } = useLayout();
  const load = useCallback(() => { api('/events/' + id).then(setEv).catch(() => router.back()); }, [id]);
  useFocusEffect(load);
  if (!ev) return <Screen bg={C.y300}><T color={C.maroon}>Loading…</T></Screen>;
  const booked = !!ev.booking, invited = ev.booking?.invited?.length || 0, multi = ev.stops.length > 1;
  const cancel = () => confirm('Cancel your booking for this table?', async () => {
    try { await api(`/events/${id}/book`, { method: 'DELETE' }); load(); } catch (e) { Alert.alert('Oops', e.message); }
  });
  const invite = () => booked ? router.push('/invite?id=' + id) : Alert.alert('Reserve first', 'Book your seat before inviting your Flames.');
  const head = (<>
    <H size={desktop ? 46 : 30} color={C.maroon}>{ev.title}</H>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
      <T size={desktop ? 13 : 11} color={C.maroon}>● {fmtDate(ev.date)}</T><T size={desktop ? 13 : 11} color={C.maroon}>● {ev.seats}/6 seats left</T>
    </View>
    {multi && <Btn label="6Flames Invites You" icon="arrow-right" textColor={C.y300} style={{ backgroundColor: C.maroon }} onPress={() => router.push('/location?id=' + id)} />}
  </>);
  const itinerary = (
      <Panel title="Itinerary" action={<View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Feather name="map" size={12} color={C.p700} /><T size={10} color={C.p700}>{ev.stops.length} location{multi ? 's' : ''}</T></View>}>
        {tip && (
          <Pressable onPress={() => setTip(false)} style={{ backgroundColor: C.y100, borderWidth: 1, borderColor: C.maroon, borderRadius: 6, padding: 8 }}>
            <T size={11} color={C.maroon}>The second location will be revealed when you check in to the first location.</T></Pressable>)}
        {ev.stops.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 54, alignItems: 'center', gap: 6 }}>
              {i === 0 && <T size={9} color={C.p700}>{s.place}</T>}
              <Pressable onPress={() => setTip(true)} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.p700, alignItems: 'center', justifyContent: 'center' }}>
                <Feather name="lock" size={11} color={C.y100} /></Pressable>
              {multi && i < ev.stops.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: C.p700 }} />}
            </View>
            <StopCard stop={s} booked={booked} invited={invited} onPin={() => router.push('/location?id=' + id)} />
          </View>))}
      </Panel>);
  const actions = (<>
      {ev.seats < 1 && !booked && <T color={C.maroon}>No seats left.</T>}
      {booked ? (
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
          <Btn label="Cancel Booking" light onPress={cancel} />
          <Btn label="Invite" icon="user-plus" textColor={C.y300} style={{ backgroundColor: C.maroon }} onPress={invite} />
        </View>
      ) : multi ? (
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
          <IconBtn name="x" size={44} label="Not for me" onPress={() => router.push('/decline?id=' + id)} />
          <Btn label="Invite" icon="user-plus" textColor={C.y300} style={{ backgroundColor: C.maroon, minWidth: 0 }} onPress={invite} />
          <Btn label="Yes" light style={{ minWidth: 0 }} onPress={() => router.push('/reserve?id=' + id)} disabled={ev.seats < 1} />
        </View>
      ) : <Btn label="Join Event" light onPress={() => router.push('/reserve?id=' + id)} disabled={ev.seats < 1} />}
  </>);
  return (
    <Screen bg={C.y300} wide><View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconBtn name="chevron-down" size={28} label="Back" onPress={() => router.back()} />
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
