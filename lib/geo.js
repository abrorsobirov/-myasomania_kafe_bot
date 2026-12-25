// Finds map coordinates for a typed address (OpenStreetMap Nominatim, free, no key),
// so staff see how far the customer is even when the customer did not share a location.
// Results are cached in data/geo-cache.json; lookups time out quickly so an order is never held up.
import { readJSON, updateJSON } from './store.js';
import { distanceKm } from './data.js';

const CACHE_KEY = 'data/geo-cache.json';
const UA = 'MyasomaniaCafeBot/1.0 (+https://myasomania-mini-app.vercel.app)';
const TIMEOUT_MS = 3500;

const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

/** Drops flat / entrance / floor / intercom details that only confuse the map search. */
export function streetPart(address) {
  return String(address || '')
    .replace(/(^|[\s,;])(кв|квартира|подъезд|под|п|этаж|эт|домофон|офис|оф|xonadon|kvartira|qavat|podyezd)(?![\p{L}])\.?\s*[\p{L}\d-]*/giu, '$1')
    .replace(/\s*[,;](\s*[,;])+/g, ',')
    .replace(/(^|[\s,])(пр-т|просп\.?|пр\.)\s*/giu, '$1проспект ')
    .replace(/(^|[\s,])ул\.\s*/giu, '$1улица ')
    .replace(/(^|[\s,])(мкр\.?|мкрн\.?|м-н)\s*/giu, '$1микрорайон ')
    .replace(/(^|[\s,])(пер\.)\s*/giu, '$1переулок ')
    .replace(/(^|[\s,])(ш\.)\s*/giu, '$1шоссе ')
    .replace(/(^|[\s,])(д\.|дом)\s*(?=\d)/giu, '$1')
    .replace(/\s+/g, ' ')
    .replace(/[\s,;]+$/, '')
    .trim();
}

/** City of the cafe: the part of the cafe address before the first comma ("Кострома, …"). */
export function cafeCity(settings) {
  const first = String(settings?.cafeAddress || '').split(',')[0].trim();
  return /\d/.test(first) ? '' : first;
}

async function nominatim(q, near) {
  const u = new URL('https://nominatim.openstreetmap.org/search');
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('limit', '1');
  u.searchParams.set('countrycodes', 'ru');
  u.searchParams.set('accept-language', 'ru');
  u.searchParams.set('q', q);
  if (near) {
    // Prefer results within ~50 km of the cafe (a street with the same name exists in many cities).
    const d = 0.5;
    u.searchParams.set('viewbox', `${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`);
    u.searchParams.set('bounded', '1');
  }
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctl.signal });
    if (!r.ok) return null;
    const [hit] = await r.json();
    if (!hit) return { none: true };
    const rank = Number(hit.place_rank) || 0;
    // rank 30 = building, 26–27 = street; lower is a whole district or city, useless for distance.
    if (rank < 26) return { none: true };
    return { lat: Number(hit.lat), lng: Number(hit.lon), exact: rank >= 28, label: String(hit.display_name || '').slice(0, 200) };
  } catch {
    return null; // timeout / network: unknown, try again next time
  } finally {
    clearTimeout(tm);
  }
}

/** Address → { lat, lng, exact, label } or null. Cached (also "not found", so we do not ask again). */
export async function geocode(query, near) {
  const key = norm(query);
  if (!key) return null;
  const cache = (await readJSON(CACHE_KEY).catch(() => null))?.data || {};
  if (cache[key]) return cache[key].none ? null : cache[key];
  const res = await nominatim(query, near);
  if (!res) return null;
  await updateJSON(CACHE_KEY, {}, (c) => {
    c[key] = { ...res, at: Date.now() };
    const keys = Object.keys(c);
    if (keys.length > 800) for (const k of keys.sort((a, b) => (c[a].at || 0) - (c[b].at || 0)).slice(0, keys.length - 800)) delete c[k];
  }).catch(() => null);
  return res.none ? null : res;
}

/** Cafe point: from Settings, or found from the cafe address. */
export async function cafePoint(settings) {
  if (settings.cafeLat != null && settings.cafeLng != null) return { lat: settings.cafeLat, lng: settings.cafeLng };
  if (!settings.cafeAddress) return null;
  const g = await geocode(settings.cafeAddress, null);
  return g ? { lat: g.lat, lng: g.lng } : null;
}

/** Typed delivery address → { km, exact, lat, lng } (straight line from the cafe) or null if not found. */
export async function distanceFromAddress(address, settings) {
  const cafe = await cafePoint(settings);
  if (!cafe) return null;
  const street = streetPart(address);
  if (street.replace(/[^\p{L}\d]/gu, '').length < 4) return null;
  const city = cafeCity(settings);
  const q = city && !norm(street).includes(norm(city)) ? `${city}, ${street}` : street;
  const g = await geocode(q, cafe);
  if (!g) return null;
  return { km: distanceKm(cafe, g), exact: g.exact, lat: g.lat, lng: g.lng };
}
