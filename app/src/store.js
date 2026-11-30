import { useEffect, useState } from 'react';
import { Share, Platform } from 'react-native';

// Tiny shared state for filters chosen on one screen and read on another.
const state = {
  homeFilters: { age: 50, distance: 80, verified: true },
  expDates: [], // 'YYYY-MM-DD'
  expAreas: [],
  giftCard: null, // id from GIFT_CARDS applied at checkout
};
const subs = new Set();
export const getStore = () => state;
export function setStore(patch) { Object.assign(state, patch); subs.forEach(f => f({ ...state })); }
export function useStore() {
  const [s, set] = useState({ ...state });
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return s;
}

export const ymd = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

// Native share sheet; on web uses navigator.share, falling back to copying the text.
export async function shareInvite(ev) {
  const message = `You're invited to "${ev.title}" on 6Flames — ${ev.area}. Pull up a chair: rsvp.6flames.app/e/${ev._id}`;
  if (Platform.OS !== 'web') return Share.share({ message });
  if (navigator.share) return navigator.share({ title: '6Flames', text: message }).catch(() => {});
  await navigator.clipboard?.writeText(message);
  alert('Invite link copied');
}
