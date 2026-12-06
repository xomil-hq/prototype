import React from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Image, Animated } from 'react-native';
import Svg, { Ellipse, Circle } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import MaterialCommunityIcons from './FlamesIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from './theme';
import { useLayout } from './layout';
import { Press, useFollow, useMotion, EASE_IN_OUT } from './motion';

// Page container. Phones: full width. Tablets: a centered 600px column.
// Desktop: a wider centered container (`wide` for the tab screens) with roomier padding.
export function Screen({ children, bg = C.bg, scroll = true, pad = 16, style, wide }) {
  const { top, bottom } = useSafeAreaInsets();
  const { desktop } = useLayout();
  const Body = scroll ? ScrollView : View;
  const maxWidth = desktop ? (wide ? 1240 : 760) : 600;
  const p = desktop ? 40 : pad, pt = desktop ? 40 : top + 20;
  return (
    <View style={{ flex: 1, backgroundColor: bg, alignItems: 'center' }}>
      <Body style={{ flex: 1, width: '100%', maxWidth }} {...(scroll ? { showsVerticalScrollIndicator: false } : {})}
        contentContainerStyle={scroll ? { padding: p, paddingTop: pt, paddingBottom: bottom + (desktop ? 48 : 32), flexGrow: 1 } : undefined}>
        {scroll ? children : <View style={[{ flex: 1, padding: p, paddingTop: pt, paddingBottom: bottom + 16 }, style]}>{children}</View>}
      </Body>
    </View>
  );
}
// Display type (Bodoni Moda) for titles; UI type (Instrument Sans) for everything else.
// Text scales up slightly on desktop.
export const H = ({ children, size = 30, color = C.t1, style, numberOfLines, selectable }) => {
  const { scale } = useLayout();
  const fontSize = Math.round(size * scale);
  const track = F.head === F.med ? -0.02 * fontSize : 0; // a sans display face reads better slightly tight
  return <Text numberOfLines={numberOfLines} selectable={selectable} style={[{ fontFamily: F.head, fontSize, lineHeight: Math.round(fontSize * 1.2), letterSpacing: track, color, textAlign: 'center' }, style]}>{children}</Text>;
};
export const T = ({ children, size = 14, color = C.t1, style, med, numberOfLines, selectable }) => {
  const { scale } = useLayout();
  return <Text numberOfLines={numberOfLines} selectable={selectable} style={[{ fontFamily: med ? F.med : F.body, fontSize: Math.round(size * scale), color, textAlign: 'center' }, style]}>{children}</Text>;
};

// Lays children out in `cols` equal columns with a gap (1 column on phones).
export function Grid({ cols = 1, gap = 12, children }) {
  const items = React.Children.toArray(children);
  if (cols <= 1) return <View style={{ gap }}>{items}</View>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2, rowGap: gap }}>
      {items.map((c, i) => <View key={i} style={{ width: `${100 / cols}%`, paddingHorizontal: gap / 2, flexDirection: 'column' }}>{c}</View>)}
    </View>
  );
}

// Six-petal mark in tangerine with the wordmark in Shrikhand (the Flames brand face).
export function Logo({ size = 64, mark = true }) {
  const { scale } = useLayout();
  return (
    <View style={{ alignItems: 'center' }}>
      {mark && <Svg width={size} height={size} viewBox="0 0 100 100">
        {[0, 1, 2, 3, 4, 5].map(i => <Ellipse key={i} cx="50" cy="27" rx="11" ry="19" fill={C.accent} transform={`rotate(${i * 60} 50 50)`} />)}
        <Circle cx="50" cy="50" r="9" fill={C.bg} />
      </Svg>}
      <Text style={{ fontFamily: F.brand, fontSize: Math.round(size * 0.6 * scale), color: C.t1 }}>6Flames</Text>
    </View>
  );
}
// Primary action: tangerine with dark ink (`light` is kept from the old theme and means the same).
// `secondary` is the quieter style: raised surface, cream text.
export function Btn({ label, onPress, icon, secondary, disabled, style, textColor }) {
  const light = secondary;
  const fg = disabled ? C.t3 : textColor || (light ? C.t1 : C.accentInk);
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ hovered, pressed }) => [{ alignSelf: 'center', minWidth: 120, height: 48, paddingHorizontal: 20, borderRadius: R.s, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, backgroundColor: disabled ? C.s2 : light ? (hovered || pressed ? C.s3 : C.s2) : (hovered || pressed ? C.accentHover : C.accent) }, style]}>
      {label ? <Text style={{ fontFamily: F.med, fontSize: 16, color: fg }}>{label}</Text> : null}
      {icon ? <Feather name={icon} size={18} color={fg} /> : null}
    </Press>
  );
}
export const Field = props =>
  <TextInput placeholderTextColor={C.t3} {...props}
    style={[{ backgroundColor: C.s1, borderColor: C.line, borderWidth: 1, borderRadius: R.s, height: 48, paddingHorizontal: 12,
      color: C.t1, fontFamily: F.body, fontSize: 16, outlineStyle: 'none' }, props.style]} />;
export const Card = ({ children, style, onPress, dark }) => {
  const P = onPress ? Press : View;
  return <P onPress={onPress} style={[{ backgroundColor: dark ? C.s2 : C.s1, borderRadius: R.m, padding: 16 }, style]}>{children}</P>;
};
export const Sheet = ({ children }) =>
  <View style={{ backgroundColor: C.s1, borderRadius: R.m, padding: 16, marginTop: 8 }}>{children}</View>;

// ---- Shared pieces ----
const round = (size, bg) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' });
export const CloseBtn = ({ onPress, bg = C.s2, color = C.t1 }) =>
  <Press onPress={onPress} hitSlop={6} scaleTo={0.95} accessibilityLabel="Close" style={round(40, bg)}><Feather name="x" size={20} color={color} /></Press>;
export const BackBtn = ({ onPress, bg = C.s2, color = C.t1 }) =>
  <Press onPress={onPress} hitSlop={6} scaleTo={0.95} accessibilityLabel="Back" style={round(40, bg)}><Feather name="chevron-left" size={20} color={color} /></Press>;
export const IconBtn = ({ name, onPress, size = 40, bg = C.s2, color = C.t1, label }) =>
  <Press onPress={onPress} hitSlop={6} scaleTo={0.95} accessibilityLabel={label || name} style={round(size, bg)}><Feather name={name} size={Math.round(size / 2)} color={color} /></Press>;

// Display-type page title on the left with optional back / close buttons.
export function TitleBar({ title, onClose, onBack, color = C.t1, size = 32 }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {onBack && <BackBtn onPress={onBack} />}
      <H size={size} color={color} style={{ textAlign: 'left', flex: 1 }}>{title}</H>
      {onClose && <CloseBtn onPress={onClose} />}
    </View>
  );
}

// Round avatar: the person's photo when `uri` is given, otherwise their initials.
// `verified`: adds the green Verified tick (ID checked through DigiLocker) at the bottom right.
export function Avatar({ name = '?', size = 36, bg = C.s3, color = C.t1, uri, verified }) {
  const [failed, setFailed] = React.useState(false);
  const pic = uri && !failed
    ? <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={name}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg }} />
    : <View style={round(size, bg)}><T med size={size * 0.38} color={color}>{name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</T></View>;
  if (!verified) return pic;
  const b = Math.max(12, Math.round(size * 0.36));
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${name}, verified`}>
      {pic}
      <View style={{ position: 'absolute', right: -2, bottom: -2, width: b, height: b, borderRadius: b / 2, backgroundColor: C.ok, borderWidth: 1.5, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name="check" size={Math.round(b * 0.62)} color={C.accentInk} /></View>
    </View>);
}
// "Verified" label shown next to a name.
export const VerifiedTag = ({ size = 12 }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: C.s1 }}
    accessibilityLabel="Verified with a government ID">
    <Feather name="check-circle" size={size} color={C.ok} /><T size={size} color={C.ok} med>Verified</T>
  </View>);

// Row of six flames; `lit` of them glow tangerine. Shown top-left on the tab screens.
export function FlamesBar({ lit = 1 }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.s1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 8, gap: 1 }}>
      {[0, 1, 2, 3, 4, 5].map(i => <MaterialCommunityIcons key={i} name="fire" size={20} color={i < lit ? C.accent : C.s3} />)}
    </View>
  );
}

// The knob slides across (180ms ease-in-out: it's moving on screen) and the track colour follows it.
export function Toggle({ value, onChange }) {
  const t = useFollow(value);
  return (
    <Pressable onPress={() => onChange(!value)} hitSlop={10} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <Animated.View style={{ width: 44, height: 24, borderRadius: 12, padding: 3, backgroundColor: t.interpolate({ inputRange: [0, 1], outputRange: [C.s3, C.accent] }) }}>
        <Animated.View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: t.interpolate({ inputRange: [0, 1], outputRange: [C.t2, C.accentInk] }),
          transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }} />
      </Animated.View>
    </Pressable>
  );
}
export function Check({ on, color = C.accent }) {
  return (
    <View style={{ width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: on ? color : C.t3, backgroundColor: on ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on && <Feather name="check" size={13} color={C.accentInk} />}
    </View>
  );
}
// Pill chip. `active` is the pressed state: cream fill with dark text.
export const Chip = ({ label, onRemove, onPress, active, light }) => {
  const fg = active ? C.bg : C.t2;
  return (
    <Press onPress={onPress || onRemove} hitSlop={4} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36, borderRadius: 999,
      backgroundColor: active ? C.t1 : light ? C.s2 : C.s1 }}>
      {onPress && !onRemove && <Feather name="plus" size={14} color={fg} />}
      <T size={14} med color={fg}>{label}</T>
      {onRemove && <Feather name="x" size={14} color={fg} />}
    </Press>);
};

// Pill switch with two options, e.g. Contacts | Met on 6Flames, Stickers | Gift Cards.
// The cream pill slides to the chosen option (200ms ease-in-out) instead of jumping. It's absolute and
// childless, so animating its width is cheap and keeps the round ends that scaleX would smear.
export function Segments({ options, value, onChange }) {
  const m = useMotion();
  const [box, setBox] = React.useState({});
  const x = React.useRef(new Animated.Value(0)).current, w = React.useRef(new Animated.Value(0)).current, placed = React.useRef(false);
  const cur = box[value];
  React.useEffect(() => {
    if (!cur) return;
    if (m.level === 'off' || !placed.current) { placed.current = true; x.setValue(cur.x); w.setValue(cur.w); return; }
    Animated.parallel([x, w].map((a, i) => Animated.timing(a, { toValue: i ? cur.w : cur.x, duration: Math.round(200 * m.k), easing: EASE_IN_OUT, useNativeDriver: false }))).start();
  }, [cur?.x, cur?.w]);
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.s1, borderRadius: 999, padding: 4, alignSelf: 'center' }}>
      {cur ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 0, height: 32, width: w, borderRadius: 999, backgroundColor: C.t1, transform: [{ translateX: x }] }} /> : null}
      {options.map(o => (
        <Pressable key={o} onPress={() => onChange(o)} hitSlop={{ top: 6, bottom: 6 }} accessibilityRole="tab" accessibilityState={{ selected: value === o }}
          onLayout={e => { const { x: lx, width } = e.nativeEvent.layout; setBox(b => ({ ...b, [o]: { x: lx, w: width } })); }}
          style={{ paddingHorizontal: 16, height: 32, borderRadius: 999, justifyContent: 'center' }}>
          <T size={14} med color={value === o ? C.bg : C.t2}>{o}</T>
        </Pressable>))}
    </View>
  );
}

// Rounded list of tappable rows with chevrons (Settings, Legal, Your Flames...).
export function MenuList({ items }) {
  return (
    <View style={{ backgroundColor: C.s1, borderRadius: R.m, overflow: 'hidden' }}>
      {items.map(([label, onPress, sub], i) => (
        <Press key={label} onPress={onPress} scaleTo={0.98} style={({ hovered }) => ({ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12,
          borderTopWidth: i ? 1 : 0, borderTopColor: C.line, backgroundColor: hovered ? C.s2 : 'transparent' })}>
          <View style={{ flex: 1, gap: 2 }}>
            <T size={16} med style={{ textAlign: 'left' }}>{label}</T>
            {sub ? <T size={13} color={C.t2} style={{ textAlign: 'left' }}>{sub}</T> : null}
          </View>
          <Feather name="chevron-right" size={18} color={C.t3} />
        </Press>))}
    </View>
  );
}

// Draggable slider (works on web and native). value in [min,max].
export function Slider({ value, min = 0, max = 100, step = 1, onChange }) {
  const [w, setW] = React.useState(1);
  const set = x => {
    const v = Math.round((min + Math.max(0, Math.min(1, x / w)) * (max - min)) / step) * step;
    if (v !== value) onChange(v);
  };
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 24, justifyContent: 'center' }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
      onResponderGrant={e => set(e.nativeEvent.locationX)} onResponderMove={e => set(e.nativeEvent.locationX)}>
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: C.s3 }}>
        <View style={{ width: pct + '%', height: 4, borderRadius: 2, backgroundColor: C.accent }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: `${pct}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: C.t1 }} />
    </View>
  );
}

// A titled section (Flames "sec-h"): heading row with an optional action, content laid directly on the page.
// `card` puts the content on a surface instead, for loose text and form rows.
export function Panel({ children, style, title, action, card }) {
  return (
    <View style={[{ gap: 12 }, card && { backgroundColor: C.s1, borderRadius: R.m, padding: 16 }, style]}>
      {(title || action) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
          <T size={14} med color={C.t1} style={{ textAlign: 'left' }}>{title}</T>{action}
        </View>)}
      {children}
    </View>
  );
}

// Section heading with an optional quiet note on the right ("Coming up", "Read only").
export const SecH = ({ children, note, style }) => (
  <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 20 }, style]}>
    <T size={14} med style={{ textAlign: 'left' }}>{children}</T>
    {note ? <T size={14} color={C.t3}>{note}</T> : null}
  </View>);
// Small rounded label, e.g. "4 seats left". tone: undefined | 'strong' | 'ok' | 'warn'.
export const Pill = ({ children, tone }) => (
  <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: C.s2 }}>
    <T size={12} med color={tone === 'strong' ? C.t1 : tone === 'ok' ? C.ok : tone === 'warn' ? C.warn : C.t2}>{children}</T>
  </View>);

// A field that shows a value but can't be edited (e.g. the name, which is fixed after sign-up).
export function LockedField({ value, hint, style, hintColor = C.t3 }) {
  return (
    <View style={{ gap: 4 }}>
      <TextInput value={value} editable={false} selectTextOnFocus={false} accessibilityLabel={value} accessibilityHint={hint}
        style={[{ backgroundColor: C.s1, borderColor: C.line, borderWidth: 1, borderRadius: R.s, height: 48, paddingHorizontal: 12,
          color: C.t2, fontFamily: F.body, fontSize: 16, outlineStyle: 'none' }, style]} />
      {hint ? <T size={12} color={hintColor} style={{ textAlign: 'left' }}>{hint}</T> : null}
    </View>
  );
}

// Small inline error under a field. Shows nothing when `msg` is empty.
export const FieldError = ({ msg, color = C.warn }) => (msg ? <T size={12} color={color} style={{ textAlign: 'left' }}>{msg}</T> : null);
