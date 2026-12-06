// Finds map coordinates for a place name ("Wellness Studio, GS Road, Guwahati") using OpenStreetMap's
// Nominatim service: free and needs no key. Results are saved on the event (see /events/:id/places), so
// each place is looked up once, not on every visit.
//
// Nominatim usage policy (https://operations.osmfoundation.org/policies/nominatim/): at most 1 request
// per second for the whole app, a User-Agent that identifies the app, show OSM attribution (the map
// does), and cache results. This module waits between calls and only runs for places with no
// coordinates yet. For heavy use, switch to a paid geocoder or put exact lat/lng on each stop.
const UA = process.env.GEOCODER_USER_AGENT || '6Flames/1.0 (support@6flames.app)';
const GAP_MS = 1100;
let last = 0;

// -> { lat, lng, label }, or null when the place wasn't found. Throws when the service didn't answer,
// so the caller can try again next time instead of remembering "not found".
async function geocode(query) {
  const q = String(query || '').trim();
  if (!q) return null;
  const wait = last + GAP_MS - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  last = Date.now();
  const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ format: 'jsonv2', limit: '1', countrycodes: 'in', q });
  let r;
  try { r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(6000) }); }
  catch (e) { console.error('Geocoding failed', e.name); throw new Error('Geocoder unavailable'); }
  if (!r.ok) { console.error('Geocoding failed', r.status); throw new Error('Geocoder unavailable'); }
  const [hit] = await r.json().catch(() => []);
  if (!hit) return null;
  const lat = Number(hit.lat), lng = Number(hit.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, label: hit.display_name || '' } : null;
}

// Stops whose place is announced later ("Revealed at check-in") have no fixed location yet.
const revealedLater = place => !String(place || '').trim() || /revealed at check[- ]?in/i.test(place);

module.exports = { geocode, revealedLater };
