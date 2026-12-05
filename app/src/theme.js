// Flames "supper-club night room" theme: one burgundy-tinted neutral ramp, cream text, and tangerine
// kept for the primary action only. Table colours (TABLE_COLORS) appear only as data: a 4px stripe
// per table, member dots in the table chat.
export const C = {
  bg: '#1C0A0C', s1: '#2A1316', s2: '#361C1F', s3: '#45282B', line: '#4A2E31',
  t1: '#F4E9DC', t2: '#CDB8AD', t3: '#A08880',
  accent: '#F05A28', accentHover: '#FF6B3A', accentInk: '#1C0A0C',
  ok: '#93B87F', warn: '#E8A33D',
};
// Brand: the wordmark only. Display: titles. UI: everything else.
export const F = { brand: 'Shrikhand_400Regular', head: 'BodoniModa_500Medium', body: 'InstrumentSans_400Regular', med: 'InstrumentSans_600SemiBold' };
export const R = { s: 10, m: 12, l: 16 };

// Flavour colours from the Flames moodboard, as [colour, ink on it]. A table always gets the same one.
export const TABLE_COLORS = [['#C8341F', '#FCE6D8'], ['#A2454A', '#F6D9C7'], ['#E8A33D', '#3A1208'], ['#B86A2C', '#FCEBD7'],
  ['#E9C46A', '#3A1A08'], ['#D9B98B', '#3A1A10'], ['#F3E3CC', '#4A1418']];
export const tableColor = id => {
  let h = 0; for (const ch of String(id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TABLE_COLORS[h % TABLE_COLORS.length];
};
