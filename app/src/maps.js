// Map links and embeds for a place.
// - EXPO_PUBLIC_GOOGLE_MAPS_KEY set: Google Maps (Maps Embed API on the web, free and unlimited; Maps Static
//   API image on phones). Restrict the key to your web domain / app in Google Cloud.
// - Not set: OpenStreetMap on the web (no key needed). Phones show the drawing plus the buttons.
// "Open in Google Maps" and "Directions" links work either way and need no key.
// `view`: { query: 'Wellness Studio, GS Road, Guwahati', lat, lng, approx, zoom }.
export const GOOGLE_MAPS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY || '';
const enc = encodeURIComponent;

// Google finds businesses by name better than by our looked-up coordinates, so links use the text.
export const searchUrl = view => `https://www.google.com/maps/search/?api=1&query=${enc(view.query)}`;
export const directionsUrl = view => `https://www.google.com/maps/dir/?api=1&destination=${enc(view.query)}`;

// Interactive map for an <iframe> (web), or null when there's nothing to show.
export function embedUrl(view) {
  if (GOOGLE_MAPS_KEY && view.query) return `https://www.google.com/maps/embed/v1/place?key=${enc(GOOGLE_MAPS_KEY)}&q=${enc(view.query)}&zoom=${view.zoom || 15}`;
  if (view.lat == null || view.lng == null) return null;
  const d = view.approx ? 0.02 : 0.006; // a neighbourhood, or a few streets around the pin
  const bbox = [view.lng - d, view.lat - d, view.lng + d, view.lat + d].map(n => n.toFixed(5)).join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${view.approx ? '' : `&marker=${view.lat},${view.lng}`}`;
}

// Map picture for phones (Google Maps Static API; needs the key), or null.
export function staticUrl(view) {
  if (!GOOGLE_MAPS_KEY || !view.query) return null;
  const marker = view.approx ? '' : `&markers=${enc('color:0xF05A28|' + view.query)}`;
  return `https://maps.googleapis.com/maps/api/staticmap?size=640x360&scale=2&zoom=${view.zoom || 15}&center=${enc(view.query)}${marker}&key=${enc(GOOGLE_MAPS_KEY)}`;
}
