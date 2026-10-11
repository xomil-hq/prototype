import React from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Platform } from 'react-native';
import Svg, { Ellipse, Circle } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from './theme';

// Centers content in a phone-width column on tablet/web, full width on phones.
export function Screen({ children, bg = C.maroon, scroll = true, pad = 20, style }) {
  const { top, bottom } = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  return (
    <View style={{ flex: 1, backgroundColor: bg, alignItems: 'center' }}>
      <Body style={{ flex: 1, width: '100%', maxWidth: 480 }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={scroll ? { padding: pad, paddingTop: top + 16, paddingBottom: bottom + 24, flexGrow: 1 } : undefined}>
        {scroll ? children : <View style={[{ flex: 1, padding: pad, paddingTop: top + 16, paddingBottom: bottom + 16 }, style]}>{children}</View>}
      </Body>
    </View>
  );
}
export const H = ({ children, size = 30, color = C.pink, style }) =>
  <Text style={[{ fontFamily: F.head, fontSize: size, color, textAlign: 'center' }, style]}>{children}</Text>;
export const T = ({ children, size = 14, color = C.y300, style, med }) =>
  <Text style={[{ fontFamily: med ? F.med : F.body, fontSize: size, color, textAlign: 'center' }, style]}>{children}</Text>;

export function Logo({ size = 64 }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {[0, 1, 2, 3, 4, 5].map(i => <Ellipse key={i} cx="50" cy="27" rx="11" ry="19" fill={C.pink} transform={`rotate(${i * 60} 50 50)`} />)}
        <Circle cx="50" cy="50" r="9" fill={C.maroon} />
      </Svg>
      <H size={44}>6Flames</H>
    </View>
  );
}
export function Btn({ label, onPress, icon, light, disabled, style }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={[{ alignSelf: 'center', minWidth: 120, height: 48, paddingHorizontal: 28, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, backgroundColor: light ? C.y100 : C.y300, opacity: disabled ? 0.5 : 1,
        borderBottomWidth: 3, borderBottomColor: 'rgba(82,18,16,0.35)' }, style]}>
      {label ? <Text style={{ fontFamily: F.med, fontSize: 16, color: C.maroon }}>{label}</Text> : null}
      {icon ? <Feather name={icon} size={18} color={C.maroon} /> : null}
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
