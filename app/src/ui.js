import React from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Platform, Image } from 'react-native';
import Svg, { Ellipse, Circle } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import MaterialCommunityIcons from './FlamesIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from './theme';
import { useLayout } from './layout';

// Page container. Phones: full width, exactly as designed. Tablets: a centered 600px column.
// Desktop: a wider centered container (`wide` for the tab screens) with roomier padding.
export function Screen({ children, bg = C.maroon, scroll = true, pad = 20, style, wide }) {
  const { top, bottom } = useSafeAreaInsets();
  const { desktop } = useLayout();
  const Body = scroll ? ScrollView : View;
  const maxWidth = desktop ? (wide ? 1240 : 760) : 600;
  const p = desktop ? 40 : pad, pt = desktop ? 40 : top + 16;
  return (
    <View style={{ flex: 1, backgroundColor: bg, alignItems: 'center' }}>
      <Body style={{ flex: 1, width: '100%', maxWidth }} {...(scroll ? { showsVerticalScrollIndicator: false } : {})}
        contentContainerStyle={scroll ? { padding: p, paddingTop: pt, paddingBottom: bottom + (desktop ? 48 : 24), flexGrow: 1 } : undefined}>
        {scroll ? children : <View style={[{ flex: 1, padding: p, paddingTop: pt, paddingBottom: bottom + 16 }, style]}>{children}</View>}
      </Body>
    </View>
  );
}
// Text scales up slightly on desktop; on phones sizes are exactly the Figma values.
export const H = ({ children, size = 30, color = C.pink, style, numberOfLines, selectable }) => {
  const { scale } = useLayout();
  return <Text numberOfLines={numberOfLines} selectable={selectable} style={[{ fontFamily: F.head, fontSize: Math.round(size * scale), color, textAlign: 'center' }, style]}>{children}</Text>;
};
export const T = ({ children, size = 14, color = C.y300, style, med, numberOfLines, selectable }) => {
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

export function Logo({ size = 64 }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {[0, 1, 2, 3, 4, 5].map(i => <Ellipse key={i} cx="50" cy="27" rx="11" ry="19" fill={C.pink} transform={`rotate(${i * 60} 50 50)`} />)}
        <Circle cx="50" cy="50" r="9" fill={C.maroon} />
      </Svg>
      <H size={Math.round(size * 0.69)}>6Flames</H>
    </View>
  );
}
export function Btn({ label, onPress, icon, light, disabled, style, textColor = C.maroon }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={[{ alignSelf: 'center', minWidth: 120, height: 48, paddingHorizontal: 28, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, backgroundColor: light ? C.y100 : C.y300, opacity: disabled ? 0.5 : 1,
        borderBottomWidth: 3, borderBottomColor: 'rgba(82,18,16,0.35)' }, style]}>
      {label ? <Text style={{ fontFamily: F.med, fontSize: 16, color: textColor }}>{label}</Text> : null}
      {icon ? <Feather name={icon} size={18} color={textColor} /> : null}
    </Pressable>
  );
}
export const Field = props =>
  <TextInput placeholderTextColor="#c99" {...props}
    style={[{ backgroundColor: C.p700, borderColor: C.pink, borderWidth: 1, borderRadius: 20, height: 44, paddingHorizontal: 16,
      color: C.y300, fontFamily: F.body, fontSize: 14, outlineStyle: 'none' }, props.style]} />;
export const Card = ({ children, style, onPress, dark }) => {
  const P = onPress ? Pressable : View;
  return <P onPress={onPress} style={[{ backgroundColor: dark ? C.maroon : C.p700, borderRadius: R.s, padding: 20, borderWidth: dark ? 0 : 1, borderColor: C.pink }, style]}>{children}</P>;
};
export const Sheet = ({ children }) =>
  <View style={{ backgroundColor: C.y100, borderRadius: R.l, padding: 20, marginTop: 8,
    ...(Platform.OS === 'web' ? { boxShadow: '0 4px 2px rgba(82,18,16,.2)' } : { elevation: 3 }) }}>{children}</View>;

// ---- Shared pieces used across the Figma screens ----
const round = (size, bg) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' });
export const CloseBtn = ({ onPress, bg = C.maroon, color = C.y300 }) =>
  <Pressable onPress={onPress} hitSlop={10} accessibilityLabel="Close" style={round(28, bg)}><Feather name="x" size={16} color={color} /></Pressable>;
export const BackBtn = ({ onPress, bg = C.p700, color = C.y300 }) =>
  <Pressable onPress={onPress} hitSlop={10} accessibilityLabel="Back" style={round(28, bg)}><Feather name="chevron-left" size={18} color={color} /></Pressable>;
export const IconBtn = ({ name, onPress, size = 32, bg = C.maroon, color = C.y300, label }) =>
  <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label || name} style={round(size, bg)}><Feather name={name} size={size / 2} color={color} /></Pressable>;

// Big Caprasimo page title on the left with a close button on the right.
export function TitleBar({ title, onClose, onBack, color = C.maroon, size = 36 }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {onBack && <BackBtn onPress={onBack} bg={color === C.maroon ? C.maroon : C.p700} />}
      <H size={size} color={color} style={{ textAlign: 'left', flex: 1 }}>{title}</H>
      {onClose && <CloseBtn onPress={onClose} bg={color === C.maroon ? C.maroon : C.y300} color={color === C.maroon ? C.y300 : C.maroon} />}
    </View>
  );
}

// Round avatar: the person's photo when `uri` is given, otherwise their initials.
export function Avatar({ name = '?', size = 36, bg = C.p50, color = C.maroon, uri }) {
  const [failed, setFailed] = React.useState(false);
  if (uri && !failed) return <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={name}
    style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg }} />;
  return <View style={round(size, bg)}><H size={size * 0.42} color={color}>{name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</H></View>;
}

// Row of six flames; `lit` of them glow yellow (rest pink). Shown top-left on the tab screens.
export function FlamesBar({ lit = 1 }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.maroon, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, gap: 1 }}>
      {[0, 1, 2, 3, 4, 5].map(i => <MaterialCommunityIcons key={i} name="fire" size={22} color={i < lit ? C.y300 : C.pink} />)}
    </View>
  );
}

export function Toggle({ value, onChange }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}
      style={{ width: 40, height: 22, borderRadius: 11, padding: 3, backgroundColor: value ? C.y300 : C.p700, borderWidth: 1, borderColor: C.y300 }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: value ? C.maroon : C.y300, alignSelf: value ? 'flex-end' : 'flex-start' }} />
    </Pressable>
  );
}
export function Check({ on, color = C.y300 }) {
  return (
    <View style={{ width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: color, backgroundColor: on ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on && <Feather name="check" size={13} color={C.maroon} />}
    </View>
  );
}
export const Chip = ({ label, onRemove, onPress, active, light }) =>
  <Pressable onPress={onPress || onRemove} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 30, borderRadius: 15,
    backgroundColor: light ? C.p700 : C.maroon, borderWidth: 1, borderColor: active ? C.y300 : C.pink }}>
    {onPress && !onRemove && <Feather name="plus" size={12} color={C.y300} />}
    <T size={12} color={C.y100}>{label}</T>
    {onRemove && <Feather name="x" size={12} color={C.y100} />}
  </Pressable>;

// Pill switch with two options, e.g. Contacts | Met on 6Flames, Stickers | Gift Cards.
export function Segments({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.y300, borderRadius: 20, padding: 3, borderWidth: 1, borderColor: C.maroon, alignSelf: 'center' }}>
      {options.map(o => (
        <Pressable key={o} onPress={() => onChange(o)} style={{ paddingHorizontal: 16, height: 32, borderRadius: 16, justifyContent: 'center',
          backgroundColor: value === o ? C.maroon : C.y300, borderWidth: value === o ? 1 : 0, borderColor: C.y300 }}>
          <T size={12} med color={value === o ? C.y300 : C.maroon}>{o}</T>
        </Pressable>))}
    </View>
  );
}

// Dark rounded list of tappable rows with chevrons (Settings, Legal, Your Flames...).
export function MenuList({ items }) {
  return (
    <View style={{ backgroundColor: C.maroon, borderRadius: R.s, overflow: 'hidden' }}>
      {items.map(([label, onPress, sub], i) => (
        <Pressable key={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10,
          borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,167,189,0.25)' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <H size={14} style={{ textAlign: 'left' }}>{label}</H>
            {sub ? <T size={11} style={{ textAlign: 'left' }}>{sub}</T> : null}
          </View>
          <Feather name="chevron-right" size={16} color={C.y300} />
        </Pressable>))}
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
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: C.p700 }}>
        <View style={{ width: pct + '%', height: 4, borderRadius: 2, backgroundColor: C.y300 }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: `${pct}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: C.y300 }} />
    </View>
  );
}

// Cream card that sits on the yellow screens, with the little ticket notches along the top edge.
export function Panel({ children, style, title, action }) {
  return (
    <View style={[{ backgroundColor: C.y100, borderRadius: R.l, padding: 16, gap: 12,
      ...(Platform.OS === 'web' ? { boxShadow: '0 4px 2px rgba(82,18,16,.2)' } : { elevation: 3 }) }, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', top: -4, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly' }}>
        {[0, 1, 2, 3].map(i => <View key={i} style={{ width: 3, height: 10, borderRadius: 2, backgroundColor: i % 2 ? C.pink : C.maroon }} />)}
      </View>
      {(title || action) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T size={13} color={C.p700} style={{ textAlign: 'left' }}>{title}</T>{action}
        </View>)}
      {children}
    </View>
  );
}

// A field that shows a value but can't be edited (e.g. the name, which is fixed after sign-up).
export function LockedField({ value, hint, style, hintColor = C.p700 }) {
  return (
    <View style={{ gap: 4 }}>
      <TextInput value={value} editable={false} selectTextOnFocus={false} accessibilityLabel={value} accessibilityHint={hint}
        style={[{ backgroundColor: C.p700, borderColor: C.pink, borderWidth: 1, borderRadius: 20, height: 44, paddingHorizontal: 16,
          color: C.y300, fontFamily: F.body, fontSize: 14, opacity: 0.75, outlineStyle: 'none' }, style]} />
      {hint ? <T size={11} color={hintColor} style={{ textAlign: 'left' }}>{hint}</T> : null}
    </View>
  );
}

// Small inline error under a field. Shows nothing when `msg` is empty.
export const FieldError = ({ msg, color = C.pink }) => (msg ? <T size={11} color={color} style={{ textAlign: 'left' }}>{msg}</T> : null);
