import React, { useCallback, useRef, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import MaterialCommunityIcons from '../../src/FlamesIcon';
import { Screen, H, T, Btn, Panel, Chip, Check, BackBtn, IconBtn } from '../../src/ui';
import TabHeader from '../../src/TabHeader';
import { api, fmtTime } from '../../src/api';
import { NEIGHBOURHOODS } from '../../src/data';
import { useStore, setStore, ymd } from '../../src/store';
import { C, R } from '../../src/theme';
import { useLayout } from '../../src/layout';
import { Grid } from '../../src/ui';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayLabel = d => { const t = ymd(new Date()), x = ymd(d); return x === t ? 'Today' : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const ddmm = s => s.slice(8) + '/' + s.slice(5, 7);
const Dark = ({ children, style }) => <View style={[{ backgroundColor: C.maroon, borderRadius: R.s, padding: 12 }, style]}>{children}</View>;

// 08.10 Slide to curate: drag the flame to the end to open the itinerary.
function SlideToCurate({ onDone }) {
  const [w, setW] = useState(1), [x, setX] = useState(0), drag = useRef({ start: 0, x: 0 });
  const max = Math.max(1, w - 40);
  // Track movement relative to where the drag began (pageX), so it works for touch and mouse alike.
  const move = e => { drag.current.x = Math.max(0, Math.min(max, e.nativeEvent.pageX - drag.current.start)); setX(drag.current.x); };
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 40, borderRadius: R.s, backgroundColor: C.p700, justifyContent: 'center', userSelect: 'none', touchAction: 'none' }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => { drag.current = { start: e.nativeEvent.pageX, x: 0 }; }}
      onResponderMove={move}
      onResponderRelease={() => { if (drag.current.x > max * 0.8) { setX(max); onDone(); } else setX(0); }}>
      <View pointerEvents="none"><T size={12}>Slide to curate</T></View>
      <View pointerEvents="none" style={{ position: 'absolute', left: x + 4, width: 32, height: 32, borderRadius: 6, backgroundColor: C.y300, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialCommunityIcons name="fire" size={20} color={C.maroon} /></View>
    </View>
  );
}

// 08.01-08.10 Your Experience with date / neighbourhood filters.
export default function Experience() {
  const router = useRouter(), { expDates, expAreas } = useStore(), { desktop, cols } = useLayout();
  const [events, setEvents] = useState([]), [mode, setMode] = useState('list'), [open, setOpen] = useState(null);
  const [dates, setDates] = useState(expDates), [areas, setAreas] = useState(expAreas);
  const load = useCallback(() => {
    const p = [expDates.length && 'dates=' + expDates.join(','), expAreas.length && 'areas=' + encodeURIComponent(expAreas.join(','))].filter(Boolean).join('&');
    api('/events' + (p ? '?' + p : '')).then(setEvents).catch(() => {});
  }, [expDates, expAreas]);
  useFocusEffect(load);
  const toggle = (list, set, v) => set(list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

  // Three weeks of dates starting this week's Sunday.
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - start.getDay());
  const days = [...Array(21)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const today = ymd(new Date());

  let body;
  if (mode === 'menu') body = (
    <Panel>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BackBtn bg={C.maroon} onPress={() => setMode('list')} /><T size={13} color={C.p700}>Select a filter</T></View>
      <Dark style={{ padding: 0 }}>
        {[['Dates', 'dates'], ['Neighbourhoods', 'areas']].map(([l, m], i) => (
          <Pressable key={m} onPress={() => setMode(m)} style={{ flexDirection: 'row', padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,167,189,0.25)' }}>
            <H size={14} style={{ flex: 1, textAlign: 'left' }}>{l}</H><Feather name="chevron-right" size={16} color={C.y300} /></Pressable>))}
      </Dark>
    </Panel>);
  else if (mode === 'dates') body = (<>
    <Panel>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BackBtn bg={C.maroon} onPress={() => setMode('menu')} /><T size={13} color={C.p700}>Select dates</T></View>
      <Dark style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row' }}>{DOW.map(d => <H key={d} size={12} color={C.y100} style={{ flex: 1 }}>{d}</H>)}</View>
        {[0, 1, 2].map(w => (
          <View key={w} style={{ flexDirection: 'row' }}>{days.slice(w * 7, w * 7 + 7).map(d => {
            const s = ymd(d), past = s < today, on = dates.includes(s);
            return (
              <Pressable key={s} disabled={past} onPress={() => toggle(dates, setDates, s)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4, borderRadius: 4,
                backgroundColor: on ? C.p700 : 'transparent', borderWidth: on ? 1 : 0, borderColor: C.y300, opacity: past ? 0.3 : 1 }}>
                <T size={10} color={C.y100}>{ddmm(s)}</T></Pressable>);
          })}</View>))}
      </Dark>
    </Panel>
    {dates.length > 0 && <Btn label="Confirm" textColor={C.y300} style={{ backgroundColor: C.maroon }} onPress={() => { setStore({ expDates: dates }); setMode('list'); }} />}
  </>);
  else if (mode === 'areas') body = (<>
    <Panel>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BackBtn bg={C.maroon} onPress={() => setMode('menu')} /><T size={13} color={C.p700}>Select neighborhoods</T></View>
      <Dark style={{ gap: 12 }}>
        {NEIGHBOURHOODS.map(a => (
          <Pressable key={a} onPress={() => toggle(areas, setAreas, a)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Check on={areas.includes(a)} /><T size={12} color={C.y100}>{a}</T></Pressable>))}
      </Dark>
    </Panel>
    {areas.length > 0 && <Btn label="Confirm" textColor={C.y300} style={{ backgroundColor: C.maroon }} onPress={() => { setStore({ expAreas: areas }); setMode('list'); }} />}
  </>);
  else body = (
    <Panel title="Your Experience" action={<IconBtn name="filter" size={26} label="Filter experiences" onPress={() => { setDates(expDates); setAreas(expAreas); setMode('menu'); }} />}>
      {(expDates.length > 0 || expAreas.length > 0) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
          {expAreas.map(a => <Chip key={a} label={a} onRemove={() => setStore({ expAreas: expAreas.filter(x => x !== a) })} />)}
          {expDates.map(d => <Chip key={d} label={ddmm(d)} onRemove={() => setStore({ expDates: expDates.filter(x => x !== d) })} />)}
        </View>)}
      {open ? (
        <Dark style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T size={11} style={{ textAlign: 'left' }}>{dayLabel(open.date)} · {fmtTime(open.date)} · {open.area.split(',')[0]}</T>
              <H size={14} style={{ textAlign: 'left' }}>{open.title}</H>
            </View>
            <IconBtn name="x" size={24} bg={C.p700} label="Close" onPress={() => setOpen(null)} />
          </View>
          <SlideToCurate onDone={() => { const id = open._id; setOpen(null); router.push('/event/' + id); }} />
        </Dark>
      ) : (
        desktop ? (
          // Desktop: each experience is its own card in a grid.
          <Grid cols={cols} gap={16}>
            {events.map(ev => (
              <Pressable key={ev._id} onPress={() => setOpen(ev)} style={{ backgroundColor: C.maroon, borderRadius: R.s, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 92 }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <T size={11} style={{ textAlign: 'left' }}>{dayLabel(ev.date)} · {fmtTime(ev.date)} · {ev.area.split(',')[0]}</T>
                  <H size={16} style={{ textAlign: 'left' }}>{ev.title}</H>
                </View>
                <Feather name="chevron-right" size={18} color={C.y300} />
              </Pressable>))}
            {!events.length && <T color={C.p700}>No experiences match these filters.</T>}
          </Grid>
        ) :
        <Dark style={{ padding: 0 }}>
          {events.map((ev, i) => (
            <Pressable key={ev._id} onPress={() => setOpen(ev)} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,167,189,0.25)' }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T size={11} style={{ textAlign: 'left' }}>{dayLabel(ev.date)} · {fmtTime(ev.date)} · {ev.area.split(',')[0]}</T>
                <H size={14} style={{ textAlign: 'left' }}>{ev.title}</H>
              </View>
              <Feather name="chevron-right" size={16} color={C.y300} />
            </Pressable>))}
          {!events.length && <T style={{ padding: 16 }}>No experiences match these filters.</T>}
        </Dark>)}
    </Panel>);

  return <Screen bg={C.y300} wide><View style={{ gap: desktop ? 24 : 14 }}><TabHeader />{body}</View></Screen>;
}
