import React, { useCallback, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, H, T, Field, Panel, IconBtn, Grid } from '../../src/ui';
import { Enter } from '../../src/motion';
import EventCard, { InviteCard } from '../../src/EventCard';
import MeButton from '../../src/MeButton';
import TableInvites from '../../src/TableInvites';
import { api } from '../../src/api';
import { useLayout } from '../../src/layout';
import { C } from '../../src/theme';

// 03.01 Home: greeting, search, invites carousel, trending events.
// Desktop: search sits beside the greeting, invites show side by side, events in a grid.
export default function Home() {
  const router = useRouter(), { desktop, cols } = useLayout();
  const [boxW, setBoxW] = useState(0); // carousel width, measured
  const [me, setMe] = useState({}), [events, setEvents] = useState([]), [q, setQ] = useState(''), [page, setPage] = useState(0);
  const load = useCallback(() => {
    api('/me').then(setMe).catch(() => router.replace('/intro'));
    api('/events' + (q ? '?q=' + encodeURIComponent(q) : '')).then(setEvents).catch(() => {});
  }, [q]);
  useFocusEffect(load);
  const invites = events.slice(0, 3);
  const cardW = Math.max(200, boxW - 24); // leave a peek of the next card
  const invite = invites[page] || invites[0];
  const search = (
    <View style={{ justifyContent: 'center', ...(desktop ? { width: 360 } : {}) }}>
      <Feather name="search" size={14} color={C.t2} style={{ position: 'absolute', left: 14, zIndex: 1 }} />
      <Field value={q} onChangeText={setQ} placeholder="Search event.." style={{ backgroundColor: C.s1, color: C.t2, height: desktop ? 42 : 36, borderColor: C.line, paddingLeft: 36 }} />
    </View>);
  return (
    <Screen bg={C.bg} wide><View style={{ gap: desktop ? 24 : 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: desktop ? 16 : 8 }}>
        <H size={34} color={C.t1} style={{ textAlign: 'left', flex: 1 }}>Hi {(me.name || '').split(' ')[0]}!</H>
        {desktop && search}
        <IconBtn name="sliders" size={desktop ? 40 : 32} label="Filters" onPress={() => router.push('/filters')} />
        <MeButton me={me} size={desktop ? 40 : 32} />
      </View>
      {!desktop && search}
      {/* Friends' invites to their tables come first: they're waiting for an answer. */}
      <TableInvites hideEmpty />
      {invite && (
        <Panel title="Invites" action={<IconBtn name="share" size={32} label="Share invite" onPress={() => router.push('/share?id=' + invite._id)} />}>
          {desktop ? (
            <Grid cols={Math.min(invites.length, 3)} gap={16}>
              {invites.map(ev => <InviteCard key={ev._id} ev={ev} style={{ flex: 1 }} onPress={() => router.push('/event/' + ev._id)} />)}
            </Grid>
          ) : (<>
            <ScrollView horizontal onLayout={e => setBoxW(e.nativeEvent.layout.width)} style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} snapToInterval={cardW + 12} decelerationRate="fast"
              onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / (cardW + 12)))}
              onScroll={e => setPage(Math.round(e.nativeEvent.contentOffset.x / (cardW + 12)))} scrollEventThrottle={64}>
              {invites.map(ev => (
                <View key={ev._id} style={{ width: cardW, marginRight: 12 }}>
                  <InviteCard ev={ev} onPress={() => router.push('/event/' + ev._id)} />
                </View>))}
            </ScrollView>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
              {invites.map((ev, i) => <View key={ev._id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === page ? C.t1 : C.s3 }} />)}
            </View>
          </>)}
        </Panel>)}
      <Panel title="Trending Events" action={<IconBtn name="refresh-cw" size={32} label="Refresh" onPress={load} />}>
        {/* One entrance for the whole list once it has loaded; cards don't stagger on a screen seen every day. */}
        <Enter key={events.length ? 'loaded' : 'empty'}><Grid cols={desktop ? Math.max(cols, 2) : 1} gap={desktop ? 16 : 12}>
          {events.map(ev => <EventCard key={ev._id} ev={ev} style={desktop ? { flex: 1 } : null} onPress={() => router.push('/event/' + ev._id)} />)}
        </Grid></Enter>
        {!events.length && <T color={C.t2}>No events found.</T>}
      </Panel>
    </View></Screen>
  );
}
