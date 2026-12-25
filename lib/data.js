import { readJSON, writeJSON, updateJSON, listKeys } from './store.js';
import { defaultMenu, DEFAULT_SETTINGS, DEFAULT_ITEMS, DEFAULT_CATEGORIES, KEBAB_IDS } from './menu-default.js';
import { verifyInitData } from './telegram.js';

const K = {
  menu: 'data/menu.json',
  settings: 'data/settings.json',
  staff: 'data/staff.json',
  counter: 'data/counter.json',
  codes: 'data/codes.json',
  phone: (uid) => `users/${uid}.json`,
  order: (id) => `orders/${id}.json`,
  userOrder: (uid, id) => `user-orders/${uid}/${id}.json`,
};
export const KEYS = K;

// A menu saved from the admin panel was copied from the defaults at that time, so photos added
// to lib/menu-default.js later would never show. Fill in a missing photo/video from the default
// item with the same id (a photo set in the admin panel always wins).
const DEFAULT_MEDIA = new Map(DEFAULT_ITEMS.map((i) => [i.id, i]));
function withDefaultMedia(menu) {
  if (!menu || !Array.isArray(menu.items)) return menu;
  // One-time change for a menu saved before the "Kebabs" category existed.
  menu.migrated = Array.isArray(menu.migrated) ? menu.migrated : [];
  if (!menu.migrated.includes('kebabs') && Array.isArray(menu.categories)) {
    if (!menu.categories.some((c) => c.id === 'kebabs')) {
      const cat = structuredClone(DEFAULT_CATEGORIES.find((c) => c.id === 'kebabs'));
      const at = menu.categories.findIndex((c) => c.id === 'grill');
      menu.categories.splice(at < 0 ? 0 : at, 0, cat);
    }
    for (const it of menu.items) if (KEBAB_IDS.includes(it.id) && it.cat === 'grill') it.cat = 'kebabs';
    menu.migrated.push('kebabs');
  }
  for (const it of menu.items) {
    const d = DEFAULT_MEDIA.get(it.id);
    if (!d) continue;
    if (!it.image && d.image) it.image = d.image;
    if (!it.video && d.video) it.video = d.video;
  }
  return menu;
}

export async function getMenu() {
  const r = await readJSON(K.menu);
  return r ? withDefaultMedia(r.data) : defaultMenu();
}
export async function saveMenu(menu) {
  await writeJSON(K.menu, menu);
}
export async function updateMenu(fn) {
  return updateJSON(K.menu, defaultMenu, (m) => fn(withDefaultMedia(m)));
}

export async function getSettings() {
  const r = await readJSON(K.settings);
  const s = { ...DEFAULT_SETTINGS, ...(r ? r.data : {}) };
  if (!String(s.cafeAddress || '').trim()) s.cafeAddress = DEFAULT_SETTINGS.cafeAddress;
  if (s.deliveryRulesV !== 1) {
    // Rules decided 2026-12-25: free from 3000 ₽ within the radius, from 5000 ₽ beyond it.
    s.freeDeliveryFrom = 3000;
    s.freeDeliveryFarFrom = 5000;
    s.deliveryRulesV = 1;
  }
  s.heroVideos = DEFAULT_SETTINGS.heroVideos; // not editable in the admin panel: always the list from the code
  return s;
}
export async function updateSettings(fn) {
  return updateJSON(K.settings, () => ({ ...DEFAULT_SETTINGS }), fn);
}

const emptyStaff = () => ({ admins: [], cashiers: [], groups: [] });
export async function getStaff() {
  const r = await readJSON(K.staff);
  return { ...emptyStaff(), ...(r ? r.data : {}) };
}
export async function updateStaff(fn) {
  return updateJSON(K.staff, emptyStaff, (s) => {
    s.admins ||= [];
    s.cashiers ||= [];
    s.groups ||= [];
    return fn(s);
  });
}

/** 'admin' | 'cashier' | null */
export function roleOf(staff, userId) {
  if (!userId) return null;
  const id = Number(userId);
  if (staff.admins.some((a) => a.id === id)) return 'admin';
  if (staff.cashiers.some((a) => a.id === id)) return 'cashier';
  return null;
}

/** Every chat that receives new orders. */
export function notifyChats(staff) {
  const seen = new Set();
  const out = [];
  for (const x of [
    ...staff.admins.filter((a) => a.notify !== false),
    ...staff.cashiers.filter((a) => a.notify !== false),
    ...staff.groups,
  ]) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    out.push({ id: x.id, lang: x.lang === 'uz' ? 'uz' : 'ru' });
  }
  return out;
}

export async function nextOrderNumber() {
  const { result } = await updateJSON(K.counter, { n: 1000 }, (c) => {
    c.n = (c.n || 1000) + 1;
    return c.n;
  });
  return result;
}

export async function getOrder(id) {
  const r = await readJSON(K.order(id));
  return r ? r.data : null;
}
export async function saveOrder(order) {
  await writeJSON(K.order(order.id), order);
}
export async function updateOrder(id, fn) {
  const { data, result } = await updateJSON(K.order(id), null, (o) => {
    if (!o) throw new Error('order not found');
    return fn(o);
  });
  return { order: data, result };
}
export async function linkUserOrder(uid, id) {
  await writeJSON(K.userOrder(uid, id), { id });
}

export async function listOrderIds(prefix = 'orders/', limit = 300) {
  const keys = await listKeys(prefix, limit);
  return keys
    .map((k) => Number(k.pathname.split('/').pop().replace('.json', '')))
    .filter(Boolean)
    .sort((a, b) => b - a);
}

export async function listOrders({ userId, limit = 60 } = {}) {
  const ids = await listOrderIds(userId ? `user-orders/${userId}/` : 'orders/', 1000);
  const top = ids.slice(0, limit);
  const orders = await Promise.all(top.map((id) => getOrder(id).catch(() => null)));
  return orders.filter(Boolean);
}

/** Authenticated Telegram user from the X-Init-Data header. */
export function userFromReq(req) {
  const init = req.headers['x-init-data'];
  const u = verifyInitData(Array.isArray(init) ? init[0] : init);
  if (u) return u;
  if (process.env.DEV_FAKE_USER_ID && !process.env.VERCEL) {
    return { id: Number(process.env.DEV_FAKE_USER_ID), first_name: 'Dev', username: 'dev' };
  }
  return null;
}

/** Is the cafe open right now according to the settings? */
export function isOpenNow(s, now = new Date()) {
  if (!s.acceptOrders) return false;
  if (!s.workFrom || !s.workTo) return true;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: s.timezone || 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const [h, m] = fmt.format(now).split(':').map(Number);
  const cur = h * 60 + m;
  const toMin = (t) => {
    const [hh, mm] = String(t).split(':').map(Number);
    return hh * 60 + (mm || 0);
  };
  const from = toMin(s.workFrom);
  const to = toMin(s.workTo);
  if (from === to) return true;
  return from < to ? cur >= from && cur < to : cur >= from || cur < to;
}

export function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function publicSettings(s) {
  const { cafeLat, cafeLng, ...rest } = s;
  return { ...rest, hasCafeLocation: cafeLat != null && cafeLng != null, cafeLat, cafeLng };
}

// ---------- login codes ----------
// The admin can change the admin and cashier codes from the bot or the admin panel.
// Until a code is changed there, the value from the Vercel env vars ADMIN_CODE / CASHIER_CODE is used.
export const CODE_RE = /^\S{6,40}$/;
export async function getCodes() {
  const r = await readJSON(K.codes);
  const c = r ? r.data : {};
  return {
    admin: c.admin || process.env.ADMIN_CODE || '',
    cashier: c.cashier || process.env.CASHIER_CODE || '',
  };
}
/** patch: { admin?, cashier? }. Returns the new codes, or throws Error('bad_code' | 'same_code'). */
export async function setCodes(patch) {
  const cur = await getCodes();
  const next = { ...cur };
  for (const k of ['admin', 'cashier']) {
    if (patch[k] == null || patch[k] === '') continue;
    const v = String(patch[k]).trim();
    if (!CODE_RE.test(v)) throw new Error('bad_code');
    next[k] = v;
  }
  if (next.admin === next.cashier) throw new Error('same_code');
  await updateJSON(K.codes, () => ({}), (d) => {
    d.admin = next.admin;
    d.cashier = next.cashier;
    d.changedAt = new Date().toISOString();
  });
  return next;
}

// ---------- verified customer phones ----------
// A customer confirms their phone once with Telegram's "share contact" (protects from fake orders).
export const normPhone = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d ? '+' + d : '';
};
export async function getVerifiedPhone(uid) {
  const r = await readJSON(K.phone(Number(uid)));
  return r?.data?.phone || '';
}
export async function setVerifiedPhone(uid, phone) {
  await writeJSON(K.phone(Number(uid)), { phone: normPhone(phone), verifiedAt: new Date().toISOString() });
  return normPhone(phone);
}
