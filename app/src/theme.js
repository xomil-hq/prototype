// Flames "supper-club night room" theme: one burgundy-tinted neutral ramp, cream text, and tangerine
// kept for the primary action only. Table colours (TABLE_COLORS) appear only as data: a 4px stripe
// per table, member dots in the table chat.
//
// C, F, R and V are live objects: picking a design variation (Settings > Appearance) rewrites them in
// place and the app re-renders, so every screen reads the current look at render time.
export const C = {};
export const F = {};
export const R = {};
// Per-variation behaviour: motion level, how a table's colour is shown, status bar text colour.
export const V = {};

const NIGHT = {
  bg: '#1C0A0C', s1: '#2A1316', s2: '#361C1F', s3: '#45282B', line: '#4A2E31',
  t1: '#F4E9DC', t2: '#CDB8AD', t3: '#A08880',
  accent: '#F05A28', accentHover: '#FF6B3A', accentInk: '#1C0A0C',
  ok: '#93B87F', warn: '#E8A33D',
};
// Brand: the wordmark only. Display: titles. UI: everything else.
const FONTS = { brand: 'Shrikhand_400Regular', head: 'BodoniModa_500Medium', body: 'InstrumentSans_400Regular', med: 'InstrumentSans_600SemiBold' };
const RADII = { s: 10, m: 12, l: 16 };

// The design variations. Each one changes colour, type, shape and motion together.
export const VARIANTS = {
  night: {
    label: 'Night room', note: 'The house look: burgundy dark, Bodoni titles, tangerine for the one action that matters.',
    C: NIGHT, F: FONTS, R: RADII, V: { motion: 'full', stripe: 'bar', bar: 'light' },
  },
  linen: {
    label: 'Linen', note: 'Daylight version of the room: warm paper, burgundy ink. Same type, same tangerine.',
    C: { bg: '#F7F0E6', s1: '#EFE4D6', s2: '#E6D7C6', s3: '#D9C6B2', line: '#DCCBB9',
      t1: '#2A1316', t2: '#5E4740', t3: '#7A625A',
      accent: '#E8602F', accentHover: '#F0733F', accentInk: '#1C0A0C', ok: '#4E7A3A', warn: '#A35F0A' },
    F: FONTS, R: RADII, V: { motion: 'full', stripe: 'bar', bar: 'dark' },
  },
  quiet: {
    label: 'Quieter', note: 'Less saturation, softer accent, shorter and calmer motion. For long evenings.',
    C: { bg: '#191314', s1: '#241C1D', s2: '#2E2526', s3: '#3B3132', line: '#3E3435',
      t1: '#EDE5DD', t2: '#C2B5AC', t3: '#978A83',
      accent: '#D9704A', accentHover: '#E3805B', accentInk: '#191314', ok: '#8FA882', warn: '#CFA060' },
    F: FONTS, R: RADII, V: { motion: 'subtle', stripe: 'bar', bar: 'light' },
  },
  distilled: {
    label: 'Distilled', note: 'One type family, tighter corners, table colour as a dot instead of a bar. Nothing extra.',
    C: NIGHT, F: { ...FONTS, head: 'InstrumentSans_600SemiBold' }, R: { s: 8, m: 8, l: 12 },
    V: { motion: 'full', stripe: 'dot', bar: 'light' },
  },
};
export const DEFAULT_VARIANT = 'night';

export function applyVariant(id) {
  const v = VARIANTS[id] || VARIANTS[DEFAULT_VARIANT];
  Object.assign(C, v.C); Object.assign(F, v.F); Object.assign(R, v.R); Object.assign(V, v.V, { id: VARIANTS[id] ? id : DEFAULT_VARIANT });
  return V.id;
}
applyVariant(DEFAULT_VARIANT);

// Flavour colours from the Flames moodboard, as [colour, ink on it]. A table always gets the same one.
export const TABLE_COLORS = [['#C8341F', '#FCE6D8'], ['#A2454A', '#F6D9C7'], ['#E8A33D', '#3A1208'], ['#B86A2C', '#FCEBD7'],
  ['#E9C46A', '#3A1A08'], ['#D9B98B', '#3A1A10'], ['#F3E3CC', '#4A1418']];
export const tableColor = id => {
  let h = 0; for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TABLE_COLORS[h % TABLE_COLORS.length];
};
