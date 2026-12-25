import {
  getMenu,
  getSettings,
  isOpenNow,
  distanceKm,
  nextOrderNumber,
  saveOrder,
  linkUserOrder,
  listOrders,
  userFromReq,
  updateOrder,
  getOrder,
  getVerifiedPhone,
  setVerifiedPhone,
} from '../lib/data.js';
import { verifyContactResponse } from '../lib/telegram.js';
import { cafePoint, distanceFromAddress } from '../lib/geo.js';
import { deliveryQuote } from '../lib/delivery-fee.js';
import { notifyNewOrder, notifyCustomer } from '../lib/orders.js';
import { handle, send, readBody } from '../lib/http.js';
import { updateJSON } from '../lib/store.js';
import crypto from 'node:crypto';

const LANGS = ['ru', 'uz', 'en'];
const clean = (s, max = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function publicOrder(o) {
  const { messages, user, webToken, ip, ...rest } = o;
  return rest;
}

/** Russian mobile/landline number typed on the website → +7XXXXXXXXXX, or '' if it does not look real. */
export function webPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
  if (d.length !== 10 || !/^[3-9]/.test(d)) return '';
  if (/^(\d)\1{9}$/.test(d) || d === '9123456789' || d === '9999999999') return '';
  return '+7' + d;
}

const WEB_LIMIT_IP = 3; // website orders per hour from one internet address
const WEB_LIMIT_PHONE = 3; // … and per phone number
const hashKey = (s) => crypto.createHash('sha256').update(String(process.env.DATA_PREFIX || 'mm') + '|' + s).digest('hex').slice(0, 20);
function clientIp(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
    .split(',')[0]
    .trim();
}

/** Spam protection for website orders: counts recent orders per IP and per phone (stored in data/web-rate.json). */
async function webRateOk(ip, phone) {
  const now = Date.now();
  const kIp = 'ip:' + hashKey(ip);
  const kPh = 'ph:' + hashKey(phone);
  const { result } = await updateJSON('data/web-rate.json', {}, (m) => {
    for (const k of Object.keys(m)) {
      m[k] = (m[k] || []).filter((t) => now - t < 3600000);
      if (!m[k].length) delete m[k];
    }
    if ((m[kIp]?.length || 0) >= WEB_LIMIT_IP || (m[kPh]?.length || 0) >= WEB_LIMIT_PHONE) return false;
    (m[kIp] ||= []).push(now);
    (m[kPh] ||= []).push(now);
    return true;
  });
  return result;
}

/** "12:abcd,13:efgh" → orders whose secret token matches (website customers keep them in the browser). */
async function webOrders(query) {
  const pairs = String(query || '')
    .split(',')
    .slice(0, 20)
    .map((p) => p.split(':'))
    .filter(([id, t]) => /^\d{1,9}$/.test(id) && /^[a-f0-9]{16,64}$/.test(t || ''));
  const out = [];
  for (const [id, t] of pairs) {
    const o = await getOrder(Number(id));
    if (o && o.webToken && o.webToken.length === t.length && crypto.timingSafeEqual(Buffer.from(o.webToken), Buffer.from(t))) out.push(o);
  }
  return out.sort((a, b) => b.id - a.id);
}

function validPoint(p) {
  const lat = Number(p?.lat);
  const lng = Number(p?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng) ? { lat, lng } : null;
}

/** Straight-line distance from the cafe: from the shared location, else from the typed address. */
async function findDistance(settings, address, rawPoint) {
  const point = validPoint(rawPoint);
  if (point) {
    const cafe = await cafePoint(settings).catch(() => null);
    if (cafe) return { km: distanceKm(cafe, point), source: 'gps', exact: true, location: point };
  }
  if (!address) return null;
  const g = await distanceFromAddress(address, settings).catch(() => null);
  if (!g) return null;
  return { km: g.km, source: 'address', exact: g.exact, location: point || { lat: g.lat, lng: g.lng, approx: true } };
}

export default handle(async (req, res) => {
  const user = userFromReq(req);
  const q = req.query || Object.fromEntries(new URL(req.url || '/', 'http://x').searchParams);

  if (!user) {
    // Website (no Telegram): read own orders by token, or place a new order below.
    if (req.method === 'GET') {
      if (q.web == null) return send(res, 401, { error: 'auth' });
      const orders = await webOrders(q.web);
      return send(res, 200, { orders: orders.map(publicOrder) }, { 'Cache-Control': 'no-store' });
    }
  }

  if (req.method === 'GET') {
    if (req.query?.phone != null || /[?&]phone\b/.test(req.url || '')) {
      return send(res, 200, { phone: await getVerifiedPhone(user.id) }, { 'Cache-Control': 'no-store' });
    }
    const orders = await listOrders({ userId: user.id, limit: 30 });
    return send(res, 200, { orders: orders.map(publicOrder) }, { 'Cache-Control': 'no-store' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });

  const body = await readBody(req);
  const web = !user;

  // Distance for the checkout screen (the app shows the delivery price before the order).
  if (body.action === 'quote') {
    const settings = await getSettings();
    const d = await findDistance(settings, clean(body.address, 400), body.location);
    return send(res, 200, d ? { km: d.km, source: d.source, exact: d.exact } : { km: null });
  }
  if (web && body.action) return send(res, 401, { error: 'auth' });

  // Phone confirmation: the signed contact from Telegram.WebApp.requestContact.
  if (body.action === 'verifyPhone') {
    const c = verifyContactResponse(body.response);
    if (!c || c.userId !== Number(user.id)) {
      // Telegram also sends the contact to the bot, which stores it (see api/bot.js) — the app re-checks.
      return send(res, 200, { phone: await getVerifiedPhone(user.id) });
    }
    return send(res, 200, { phone: await setVerifiedPhone(user.id, c.phone) });
  }
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  if (web) {
    if (settings.webOrders === false) return send(res, 401, { error: 'auth' });
    // Honeypot: a hidden field that people never fill, and a form sent in under 4 seconds — both mean a bot.
    if (body.website || (Number(body.formMs) || 0) < 4000) return send(res, 400, { error: 'spam' });
  }

  if (!isOpenNow(settings)) return send(res, 400, { error: 'closed' });

  const type = body.type === 'pickup' ? 'pickup' : 'delivery';
  if (type === 'delivery' && !settings.delivery) return send(res, 400, { error: 'no_delivery' });
  if (type === 'pickup' && !settings.pickup) return send(res, 400, { error: 'no_pickup' });

  const payment = body.payment === 'sbp' ? 'sbp' : 'cash';
  if (payment === 'sbp' && !settings.paySbp) return send(res, 400, { error: 'no_sbp' });
  if (payment === 'cash' && !settings.payCash) return send(res, 400, { error: 'no_cash' });

  const lang = LANGS.includes(body.lang) ? body.lang : 'ru';
  const byId = new Map(menu.items.map((i) => [i.id, i]));
  const items = [];
  for (const line of Array.isArray(body.items) ? body.items.slice(0, 60) : []) {
    const it = byId.get(String(line.id));
    const qty = Math.floor(Number(line.qty));
    if (!it || !it.available || !(qty > 0) || qty > 200) continue;
    items.push({
      id: it.id,
      name: it.name.ru || Object.values(it.name)[0],
      nameLocal: it.name[lang] || it.name.ru,
      nameUz: it.name.uz || '',
      unit: it.unit,
      qty,
      price: it.price,
      sum: it.price * qty,
    });
  }
  if (!items.length) return send(res, 400, { error: 'empty' });

  const subtotal = items.reduce((s, i) => s + i.sum, 0);
  if (settings.minOrder && subtotal < settings.minOrder) return send(res, 400, { error: 'min_order', minOrder: settings.minOrder });

  const name = clean(body.name, 80);
  let phone = clean(body.phone, 40);
  let phoneVerified = false;
  if (web) {
    phone = webPhone(phone);
    if (!phone) return send(res, 400, { error: 'phone_format' });
  } else if (settings.requirePhone !== false) {
    // Only a phone confirmed through Telegram is accepted (protection from fake orders).
    phone = await getVerifiedPhone(user.id);
    if (!phone) return send(res, 400, { error: 'phone_unverified' });
    phoneVerified = true;
  } else {
    const v = await getVerifiedPhone(user.id);
    phoneVerified = Boolean(v) && v.replace(/\D/g, '').slice(-10) === phone.replace(/\D/g, '').slice(-10);
  }
  if (!name || phone.replace(/\D/g, '').length < 10) return send(res, 400, { error: 'contact' });

  let address = '';
  let location = null;
  let dist = null;
  let distSource = null; // 'gps' (customer shared location) | 'address' (found from the typed address)
  let distExact = false;
  if (type === 'delivery') {
    address = clean(body.address, 400);
    if (!address) return send(res, 400, { error: 'address' });
    const d = await findDistance(settings, address, body.location);
    if (d) {
      dist = d.km;
      distSource = d.source;
      distExact = d.exact;
      location = d.location;
    } else location = validPoint(body.location);
  }

  const quote = type === 'delivery' ? deliveryQuote(settings, subtotal, dist) : null;
  const deliveryFee = quote ? quote.fee : 0;

  if (web && !(await webRateOk(clientIp(req), phone))) return send(res, 429, { error: 'too_many' });

  const id = await nextOrderNumber();
  const order = {
    id,
    createdAt: new Date().toISOString(),
    status: 'new',
    source: web ? 'web' : 'telegram',
    lang,
    user: web ? null : { id: user.id, name: [user.first_name, user.last_name].filter(Boolean).join(' '), username: user.username || '', lang },
    customer: { name, phone, phoneVerified },
    ...(web ? { webToken: crypto.randomBytes(16).toString('hex') } : {}),
    type,
    address,
    location,
    distanceKm: dist,
    distanceSource: distSource,
    distanceExact: distExact,
    deliveryRadiusKm: Number(settings.deliveryRadiusKm) || null,
    deliveryByKm: quote ? quote.byKm : false,
    deliveryKmUnknown: quote ? quote.unknownKm : false,
    payment,
    comment: clean(body.comment, 500),
    items,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    needsWeigh: items.some((i) => i.unit === 'g100'),
    weighed: false,
    // set by staff with "paid"; used to show extra payment or refund after weighing
    paidTotal: null,
    messages: [],
    history: [{ status: 'new', at: new Date().toISOString() }],
  };
  await saveOrder(order);
  if (!web) await linkUserOrder(user.id, id);

  const { messages } = await notifyNewOrder(order);
  if (messages.length) {
    await updateOrder(id, (o) => {
      o.messages = messages;
    }).catch((e) => console.warn('save messages', e));
  }
  await notifyCustomer(order, 'created', settings);

  send(res, 200, { order: publicOrder(order), ...(web ? { webToken: order.webToken } : {}) });
});
