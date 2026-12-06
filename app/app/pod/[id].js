import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { H, T, Btn, Field, BackBtn, Avatar, Segments } from '../../src/ui';
import { TableViz, Leader } from '../../src/TableViz';
import { api, fmtDate, fmtTime, photoUrl } from '../../src/api';
import { C, R, tableColor } from '../../src/theme';
import { useLayout } from '../../src/layout';
import { Enter } from '../../src/motion';

const POLL_MS = 4000;
const clock = d => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const opensWhen = d => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// A table's group chat: who's seated, conversation starters, messages and a composer.
// New messages arrive by polling every few seconds while the screen is open.
export default function Pod() {
  const router = useRouter(), { id } = useLocalSearchParams(), { top, bottom } = useSafeAreaInsets(), { desktop } = useLayout();
  const [pod, setPod] = useState(null), [msgs, setMsgs] = useState([]), [err, setErr] = useState('');
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [view, setView] = useState('Chat');
  const scroll = useRef(null), lastAt = useRef(null), initial = useRef(null); // ids already there on open don't animate
  const back = () => (router.canGoBack() ? router.back() : router.replace('/pods'));

  const merge = list => setMsgs(prev => {
    const seen = new Set(prev.map(m => String(m._id)));
    const next = [...prev, ...list.filter(m => !seen.has(String(m._id)))];
    if (next.length) lastAt.current = next[next.length - 1].at;
    return next;
  });
  const load = useCallback(async (full) => {
    try {
      const r = await api(`/events/${id}/pod` + (!full && lastAt.current ? '?after=' + encodeURIComponent(lastAt.current) : ''));
      setPod(r); setErr('');
      if (full) { lastAt.current = null; setMsgs([]); initial.current = new Set(r.messages.map(m => String(m._id))); }
      merge(r.messages);
    } catch (e) { if (full) setErr(e.message); }
  }, [id]);
  useFocusEffect(useCallback(() => {
    load(true);
    const t = setInterval(() => load(false), POLL_MS);
    return () => clearInterval(t);
  }, [load]));
  useEffect(() => { if (view === 'Chat') setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [msgs.length, view]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    try { const m = await api(`/events/${id}/pod`, { method: 'POST', body: { text: t } }); setText(''); merge([m]); setErr(''); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (!pod) return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 16, paddingTop: top + 20, gap: 16 }}>
      <BackBtn onPress={back} />
      <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 16, gap: 12, alignItems: 'flex-start' }}>
        <T size={14} color={C.t2} style={{ textAlign: 'left' }}>{err || 'Loading the table chat…'}</T>
        {err ? <Btn label="Back to pods" onPress={() => router.replace('/pods')} style={{ alignSelf: 'flex-start' }} /> : null}
      </View>
    </View>);

  const ev = pod.event, [stripe] = tableColor(ev._id);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: desktop ? 760 : 600 }}>
        <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingTop: top + 20, gap: 16, flexGrow: 1 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 4, borderTopColor: stripe, paddingTop: 12 }}>
            <BackBtn onPress={back} />
            <View style={{ flex: 1 }}>
              <H size={24} style={{ textAlign: 'left' }} numberOfLines={2}>{ev.title}</H>
              <T size={14} color={C.t2} style={{ textAlign: 'left' }}>{fmtDate(ev.date)}, {fmtTime(ev.date)} · {ev.area}</T>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {pod.members.map(m => {
              const [c] = tableColor(m._id), name = String(m._id) === String(pod.me) ? 'You' : m.name;
              return (
                <View key={m._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, paddingLeft: 4, paddingRight: 12, borderRadius: 999, backgroundColor: C.s1 }}>
                  <Avatar name={m.name} size={24} bg={c} color={C.accentInk} uri={photoUrl(m)} verified={m.verified} />
                  <T size={14} med>{name}</T>
                </View>);
            })}
          </View>

          <Segments options={['Chat', 'Table']} value={view} onChange={setView} />

          {view === 'Table' ? <TableDetails pod={pod} /> : <>
          {pod.prompts?.length ? (
            <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 16, gap: 8 }}>
              <T size={14} med style={{ textAlign: 'left' }}>Conversation starters</T>
              {pod.prompts.map((q, i) => <T key={i} size={14} color={C.t2} style={{ textAlign: 'left' }}>{q}</T>)}
            </View>) : null}

          {pod.chatOpen === false ? (
            // Locked until 3 hours before the table. Polling keeps running, so it opens by itself.
            <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 16, gap: 8, minHeight: 180, justifyContent: 'center', alignItems: 'center', flexGrow: 1 }}>
              <Feather name="clock" size={22} color={C.t2} />
              <T size={16} med>The chat opens 3 hours before the table</T>
              <T size={14} color={C.t2}>{opensWhen(pod.opensAt)}. Until then, see who’s seated under Table.</T>
            </View>
          ) : <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 12, gap: 8, minHeight: 180, justifyContent: 'flex-end', flexGrow: 1 }}>
            {msgs.length ? msgs.map(m => {
              const fresh = initial.current && !initial.current.has(String(m._id));
              const Wrap = fresh ? Enter : React.Fragment;
              if (m.system) return <Wrap key={m._id}><T size={12} color={C.t3}>{m.text} · {clock(m.at)}</T></Wrap>;
              const mine = String(m.user) === String(pod.me);
              return (
                <Wrap key={m._id}><View style={{ maxWidth: '80%', alignSelf: mine ? 'flex-end' : 'flex-start', backgroundColor: mine ? C.s3 : C.s2, borderRadius: R.m, paddingVertical: 8, paddingHorizontal: 12 }}>
                  <T size={12} med color={C.t3} style={{ textAlign: 'left' }}>{mine ? 'You' : m.name} · {clock(m.at)}</T>
                  <T size={14} style={{ textAlign: 'left' }} selectable>{m.text}</T>
                </View></Wrap>);
            }) : <T size={14} color={C.t3} style={{ alignSelf: 'center', marginVertical: 'auto' }}>No messages yet. Introduce yourself before you meet.</T>}
          </View>}
          </>}
          {!(pod.seated ?? pod.canPost) && <T size={14} color={C.warn} style={{ textAlign: 'left' }}>You gave up your seat, so this chat is read-only for you. Save a seat again to rejoin the conversation.</T>}
          <Btn label="View table details" secondary style={{ alignSelf: 'stretch' }} onPress={() => router.push('/event/' + ev._id)} />
        </ScrollView>

        {pod.canPost && view === 'Chat' && (
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 12, gap: 6, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
            {err ? <T size={12} color={C.warn} style={{ textAlign: 'left' }}>{err}</T> : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Field value={text} onChangeText={setText} onSubmitEditing={send} maxLength={500} placeholder="Message the table"
                  accessibilityLabel="Message the table" returnKeyType="send" blurOnSubmit={false} />
              </View>
              <Btn label="Send" onPress={send} disabled={busy || !text.trim()} style={{ minWidth: 0 }} />
            </View>
          </View>)}
      </View>
    </KeyboardAvoidingView>
  );
}

// The "Table" view: who's sitting where, the details and the plan for the night.
function TableDetails({ pod }) {
  const ev = pod.event, others = pod.members.filter(m => String(m._id) !== String(pod.me)).map(m => m.name);
  const seated = pod.members.length, cap = ev.capacity || seated;
  const note = (pod.seated ?? pod.canPost)
    ? 'The outlined seat is yours. ' + (others.length ? `Seated with ${others.slice(0, 4).join(', ')}${others.length > 4 ? ' and more' : ''}.` : 'You’re the first one here.')
    : 'You gave up your seat. Save it again from the table details while it’s free.';
  const stops = ev.stops || [];
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 12 }}>
        <T size={14} med style={{ textAlign: 'left' }}>The table</T>
        <TableViz members={pod.members} capacity={cap} me={pod.me} />
        <T size={14} color={C.t2}>{note}</T>
      </View>
      <View style={{ gap: 8 }}>
        <T size={14} med style={{ textAlign: 'left', marginBottom: 4 }}>Details</T>
        <Leader label="When" value={`${fmtDate(ev.date)}, ${fmtTime(ev.date)}`} />
        <Leader label="Where" value={ev.area} />
        <Leader label="Venue" value={stops[0]?.place || 'Shared before the night'} />
        <Leader label="Seats" value={`${seated} of ${cap} taken`} />
        {ev.price != null && <Leader label="Price" value={`₹${ev.price} a seat`} />}
      </View>
      {stops.length ? (
        <View style={{ gap: 12 }}>
          <T size={14} med style={{ textAlign: 'left' }}>The plan</T>
          {stops.map((st, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ alignItems: 'center', width: 12 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: i === 0 ? C.accent : C.s3 }} />
                {i < stops.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: C.s3, marginTop: 4 }} />}
              </View>
              <View style={{ flex: 1, paddingBottom: 12 }}>
                <T size={12} color={C.t3} style={{ textAlign: 'left' }}>{st.time}</T>
                <H size={20} style={{ textAlign: 'left' }}>{st.title}</H>
                <T size={14} color={C.t2} style={{ textAlign: 'left' }}>{st.place}</T>
              </View>
            </View>))}
        </View>) : null}
    </View>);
}
