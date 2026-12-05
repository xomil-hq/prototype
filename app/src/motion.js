import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, AccessibilityInfo, Platform, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { V, applyVariant, DEFAULT_VARIANT } from './theme';

// Motion rules (Emil Kowalski's design-engineering notes + Impeccable's animate reference):
// - only transform and opacity move; colour changes are instant or follow the platform
// - UI motion stays under 300ms; press feedback 100-160ms; exits run faster than entrances
// - ease-out for anything entering or responding, never ease-in; nothing enters from scale(0)
// - lists stagger 30-80ms apart, capped so a long list never waits on its tail
// - with Reduce Motion on, transforms go away and only opacity stays
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1); // responses: press, toggle, segments
export const ARRIVE = Easing.bezier(0.16, 1, 0.3, 1); // confident arrivals: content entering
const native = Platform.OS !== 'web';

// ---- Design variation + reduced motion, shared through context ----
const KEY = 'designVariant';
const Ctx = createContext({ id: DEFAULT_VARIANT, set: () => {}, reduced: false });
export const useDesign = () => useContext(Ctx);

// Loads the saved variation before the app renders (returns null until then).
export function DesignProvider({ children }) {
  const [id, setId] = useState(null), [reduced, setReduced] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setId(applyVariant(v))).catch(() => setId(applyVariant(DEFAULT_VARIANT)));
    AccessibilityInfo.isReduceMotionEnabled?.().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduced);
    return () => sub?.remove?.();
  }, []);
  const set = next => { setId(applyVariant(next)); AsyncStorage.setItem(KEY, next).catch(() => {}); };
  if (!id) return null;
  return <Ctx.Provider value={{ id, set, reduced }}>{children}</Ctx.Provider>;
}

// 'off' when the OS asks for reduced motion, otherwise the variation's level ('full' | 'subtle').
export function useMotion() {
  const { reduced } = useDesign();
  const level = reduced ? 'off' : V.motion;
  return { level, rise: level === 'full' ? 8 : level === 'subtle' ? 4 : 0, stagger: level === 'full' ? 40 : 24, k: level === 'subtle' ? 0.8 : 1 };
}

// Fades and lifts its child into place once, on mount. `index` staggers items in a list.
export function Enter({ children, index = 0, style }) {
  const m = useMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: Math.round(260 * m.k), delay: Math.min(index, 6) * m.stagger, easing: ARRIVE, useNativeDriver: native }).start();
  }, []);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [m.rise, 0] });
  return <Animated.View style={[{ opacity: t, transform: [{ translateY }] }, style]}>{children}</Animated.View>;
}

// Pressable that dips to 0.97 while held (160ms ease-out) and comes back a touch faster.
// Takes the same props as Pressable, including a style function of ({ hovered, pressed }).
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Press({ style, children, scaleTo = 0.97, onPressIn, onPressOut, onHoverIn, onHoverOut, ...p }) {
  const m = useMotion();
  const s = useRef(new Animated.Value(1)).current;
  const [hovered, setHovered] = useState(false), [pressed, setPressed] = useState(false);
  const to = (v, d) => m.level !== 'off' && !p.disabled && Animated.timing(s, { toValue: v, duration: d, easing: EASE_OUT, useNativeDriver: native }).start();
  const base = typeof style === 'function' ? style({ hovered, pressed }) : style;
  return (
    <AnimatedPressable {...p}
      onPressIn={e => { setPressed(true); to(scaleTo, 160); onPressIn?.(e); }}
      onPressOut={e => { setPressed(false); to(1, 120); onPressOut?.(e); }}
      onHoverIn={e => { setHovered(true); onHoverIn?.(e); }} onHoverOut={e => { setHovered(false); onHoverOut?.(e); }}
      style={[base, { transform: [{ scale: s }] }]}>
      {typeof children === 'function' ? children({ hovered, pressed }) : children}
    </AnimatedPressable>
  );
}

// Animated 0→1 value that follows `on` (toggles, selected states).
export function useFollow(on, duration = 180) {
  const m = useMotion();
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (m.level === 'off') return v.setValue(on ? 1 : 0);
    Animated.timing(v, { toValue: on ? 1 : 0, duration: Math.round(duration * m.k), easing: EASE_OUT, useNativeDriver: false }).start();
  }, [on]);
  return v;
}
