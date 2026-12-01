import AsyncStorage from '@react-native-async-storage/async-storage';
export const BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
export async function api(path, { method = 'GET', body } = {}) {
  const t = await AsyncStorage.getItem('token');
  const r = await fetch(BASE + path, { method,
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) },
    body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
export const setToken = t => (t ? AsyncStorage.setItem('token', t) : AsyncStorage.removeItem('token'));
export const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = d => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
// Profile photo URL for a user object that has `_id` and `photoV` (null when they have no photo).
export const photoUrl = u => (u && u.photoV ? `${BASE}/users/${u._id}/photo?v=${u.photoV}` : null);
