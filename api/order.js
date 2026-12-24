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
} from '../lib/data.js';
import { notifyNewOrder, notifyCustomer } from '../lib/orders.js';
import { handle, send, readBody } from '../lib/http.js';

const LANGS = ['ru', 'uz', 'en'];
const clean = (s, max = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function publicOrder(o) {
  const { messages, user, ...rest } = o;
  return rest;
}

export default handle(async (req, res) => {
  const user = userFromReq(req);
  if (!user) return send(res, 401, { error: 'auth' });

  if (req.method === 'GET') {
    const orders = await listOrders({ userId: user.id, limit: 30 });
    return send(res, 200, { orders: orders.map(publicOrder) }, { 'Cache-Control': 'no-store' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });

  const body = await readBody(req);
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);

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
  const phone = clean(body.phone, 40);
  if (!name || phone.replace(/\D/g, '').length < 10) return send(res, 400, { error: 'contact' });

  let address = '';
  let location = null;
  let dist = null;
  if (type === 'delivery') {
    address = clean(body.address, 400);
    if (!address) return send(res, 400, { error: 'address' });
    const lat = Number(body.location?.lat);
    const lng = Number(body.location?.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      location = { lat, lng };
      if (settings.cafeLat != null && settings.cafeLng != null) {
        dist = distanceKm({ lat: settings.cafeLat, lng: settings.cafeLng }, location);
        if (settings.deliveryRadiusKm && dist > settings.deliveryRadiusKm + 0.3) {
          return send(res, 400, { error: 'too_far', distanceKm: dist, radius: settings.deliveryRadiusKm });
        }
      }
    }
  }

  let deliveryFee = 0;
  if (type === 'delivery') {
    deliveryFee = Number(settings.deliveryFee) || 0;
    if (settings.freeDeliveryFrom && subtotal >= settings.freeDeliveryFrom) deliveryFee = 0;
  }

  const id = await nextOrderNumber();
  const order = {
    id,
    createdAt: new Date().toISOString(),
    status: 'new',
    user: { id: user.id, name: [user.first_name, user.last_name].filter(Boolean).join(' '), username: user.username || '', lang },
    customer: { name, phone },
    type,
    address,
    location,
    distanceKm: dist,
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
  await linkUserOrder(user.id, id);

  const { messages } = await notifyNewOrder(order);
  if (messages.length) {
    await updateOrder(id, (o) => {
      o.messages = messages;
    }).catch((e) => console.warn('save messages', e));
  }
  await notifyCustomer(order, 'created', settings);

  send(res, 200, { order: publicOrder(order) });
});
