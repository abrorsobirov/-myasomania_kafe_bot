import crypto from 'node:crypto';
import {
  updateOrder,
  getMenu,
  getSettings,
  getStaff,
  updateMenu,
  updateSettings,
  updateStaff,
  roleOf,
  userFromReq,
  listOrders,
  getOrder,
  getCodes,
  setCodes,
} from '../lib/data.js';
import { DEFAULT_SETTINGS } from '../lib/menu-default.js';
import { saveImage } from '../lib/store.js';
import { setOrderStatus, notifyAdjusted, refreshStaffMessages, notifyMenuChange } from '../lib/orders.js';
import { handle, send, readBody } from '../lib/http.js';
import { passwordRole, makeSession, sessionRole } from '../lib/session.js';
import { currentReport } from '../lib/report.js';

const LANGS = ['ru', 'uz', 'en'];
const UNITS = ['g100', 'pc', 'portion', 'l', 'order'];
const STATUSES = ['new', 'accepted', 'cooking', 'delivering', 'ready', 'done', 'canceled'];

const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
function names(obj, max = 200) {
  const out = {};
  for (const l of LANGS) out[l] = str(obj?.[l], max);
  if (!out.ru) out.ru = out.uz || out.en;
  return out;
}
const slug = () => crypto.randomBytes(5).toString('hex');
// accepts our own uploads only: Vercel Blob URLs, or local keys in dev
const mediaRef = (v) =>
  typeof v === 'string' && (/^img\/[\w.\-]+$/.test(v) || /^\/menu\/[\w.\-]+$/.test(v) || /^https:\/\/[\w-]+\.(public|private)\.blob\.vercel-storage\.com\//.test(v)) ? v.slice(0, 500) : null;

export default handle(async (req, res) => {
  const body = req.method === 'POST' ? await readBody(req) : {};
  if (body.action === 'login') {
    const codes = await getCodes();
    const r = passwordRole(body.password, codes);
    if (!r) {
      await new Promise((ok) => setTimeout(ok, 600));
      return send(res, 401, { error: 'bad_password' });
    }
    return send(res, 200, { role: r, session: makeSession(r, codes) });
  }
  const codes = await getCodes();
  const webRole = sessionRole(req, codes);
  const user = userFromReq(req) || (webRole ? { id: 0, first_name: webRole === 'admin' ? 'Админ (сайт)' : 'Кассир (сайт)' } : null);
  if (!user) return send(res, 401, { error: 'auth' });
  const staff = await getStaff();
  const role = roleOf(staff, user.id) || webRole;

  if (req.method === 'GET') {
    return send(res, 200, { role }, { 'Cache-Control': 'no-store' });
  }
  if (!role) return send(res, 403, { error: 'forbidden' });

  const a = body.action;
  const isAdmin = role === 'admin';
  const byName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || String(user.id);
  const actor = { id: Number(user.id), name: byName, role };
  const adminOnly = () => {
    if (!isAdmin) {
      send(res, 403, { error: 'admin_only' });
      return true;
    }
    return false;
  };

  switch (a) {
    case 'load': {
      const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
      return send(res, 200, {
        role,
        me: Number(user.id),
        menu,
        settings,
        staff: isAdmin ? staff : null,
        codes: isAdmin ? codes : null,
        notify: [...staff.admins, ...staff.cashiers].find((x) => x.id === Number(user.id))?.notify !== false,
        staffLang: [...staff.admins, ...staff.cashiers].find((x) => x.id === Number(user.id))?.lang || null,
      });
    }

    // ---------- orders ----------
    case 'orders': {
      const orders = await listOrders({ limit: Math.min(Number(body.limit) || 50, 100) });
      return send(res, 200, { orders: orders.map(({ messages, ...o }) => o) });
    }
    case 'orderStatus': {
      const id = Number(body.id);
      if (!STATUSES.includes(body.status)) return send(res, 400, { error: 'status' });
      if (!(await getOrder(id))) return send(res, 404, { error: 'not_found' });
      const { order } = await setOrderStatus(id, body.status, byName);
      const { messages, ...o } = order;
      return send(res, 200, { order: o });
    }

    case 'adjustOrder': {
      // exact weights after cooking: [{ id, grams }] (and optional qty for pieces)
      const id = Number(body.id);
      if (!(await getOrder(id))) return send(res, 404, { error: 'not_found' });
      const changes = new Map((Array.isArray(body.items) ? body.items : []).map((x) => [String(x.id), x]));
      const { order } = await updateOrder(id, (o) => {
        if (o.status === 'done' || o.status === 'canceled') throw new Error('order_closed');
        for (const it of o.items) {
          const c = changes.get(it.id);
          if (!c) continue;
          if (it.unit === 'g100') {
            const g = Math.round(Number(c.grams));
            if (!(g > 0) || g > 50000) continue;
            it.grams = g;
            it.sum = Math.round((it.price * g) / 100);
          } else {
            const q = Math.round(Number(c.qty));
            if (!(q > 0) || q > 500) continue;
            it.qty = q;
            it.sum = it.price * q;
          }
        }
        o.subtotal = o.items.reduce((s, i) => s + i.sum, 0);
        o.total = o.subtotal + (o.deliveryFee || 0);
        o.weighed = true;
        o.history ||= [];
        o.history.push({ status: 'weighed', at: new Date().toISOString(), by: byName });
      });
      await refreshStaffMessages(order);
      await notifyAdjusted(order, await getSettings());
      const { messages, ...o } = order;
      return send(res, 200, { order: o });
    }
    case 'markPaid': {
      const id = Number(body.id);
      const { order } = await updateOrder(id, (o) => {
        o.paidTotal = body.paid ? o.total : null;
      });
      await refreshStaffMessages(order);
      const { messages, ...o } = order;
      return send(res, 200, { order: o });
    }

    // ---------- menu (admin + cashier) ----------
    case 'saveItem': {
      const src = body.item || {};
      const changes = [];
      const { data } = await updateMenu((m) => {
        changes.length = 0;
        const catOk = m.categories.some((c) => c.id === src.cat);
        if (!catOk) throw new Error('bad category');
        const price = Math.max(0, Math.round(Number(src.price) || 0));
        const unit = UNITS.includes(src.unit) ? src.unit : 'portion';
        const patch = {
          cat: src.cat,
          name: names(src.name, 120),
          desc: src.desc && LANGS.some((l) => str(src.desc[l])) ? names(src.desc, 600) : null,
          price,
          unit,
          weight: str(src.weight, 30),
          preorder: Boolean(src.preorder),
          popular: Boolean(src.popular),
          available: src.available !== false,
          image: mediaRef(src.image),
          video: mediaRef(src.video),
        };
        if (!patch.name.ru) throw new Error('name required');
        const idx = m.items.findIndex((i) => i.id === src.id);
        if (idx >= 0) {
          if (m.items[idx].price !== price) changes.push({ kind: 'price', name: patch.name, from: m.items[idx].price, to: price });
          m.items[idx] = { ...m.items[idx], ...patch };
        } else {
          m.items.push({ id: 'i-' + slug(), order: Math.max(0, ...m.items.map((i) => i.order || 0)) + 1, ...patch });
          changes.push({ kind: 'added', name: patch.name, to: price });
        }
      });
      await notifyMenuChange(changes, actor);
      return send(res, 200, { menu: data });
    }
    case 'patchItem': {
      // quick edits from the list: price / available
      const changes = [];
      const { data } = await updateMenu((m) => {
        changes.length = 0;
        const it = m.items.find((i) => i.id === body.id);
        if (!it) throw new Error('item not found');
        if (body.price != null) {
          const price = Math.max(0, Math.round(Number(body.price) || 0));
          if (price !== it.price) changes.push({ kind: 'price', name: it.name, from: it.price, to: price });
          it.price = price;
        }
        if (body.available != null) it.available = Boolean(body.available);
      });
      await notifyMenuChange(changes, actor);
      return send(res, 200, { menu: data });
    }
    case 'deleteItem': {
      const changes = [];
      const { data } = await updateMenu((m) => {
        changes.length = 0;
        const it = m.items.find((i) => i.id === body.id);
        if (it) changes.push({ kind: 'removed', name: it.name });
        m.items = m.items.filter((i) => i.id !== body.id);
      });
      await notifyMenuChange(changes, actor);
      return send(res, 200, { menu: data });
    }
    case 'moveItem': {
      const { data } = await updateMenu((m) => {
        const it = m.items.find((i) => i.id === body.id);
        if (!it) return;
        const list = m.items.filter((i) => i.cat === it.cat).sort((x, y) => (x.order || 0) - (y.order || 0));
        const pos = list.indexOf(it);
        const swap = list[pos + (body.dir === 'up' ? -1 : 1)];
        if (!swap) return;
        const t = it.order;
        it.order = swap.order;
        swap.order = t;
        if (it.order === swap.order) it.order += body.dir === 'up' ? -0.5 : 0.5;
      });
      return send(res, 200, { menu: data });
    }
    case 'saveCategory': {
      const src = body.category || {};
      const { data } = await updateMenu((m) => {
        const nm = names(src.name, 60);
        if (!nm.ru) throw new Error('name required');
        const c = m.categories.find((x) => x.id === src.id);
        if (c) {
          c.name = nm;
          if (src.icon) c.icon = str(src.icon, 20);
        } else m.categories.push({ id: 'c-' + slug(), icon: str(src.icon, 20) || 'mains', name: nm });
      });
      return send(res, 200, { menu: data });
    }
    case 'moveCategory': {
      const { data } = await updateMenu((m) => {
        const i = m.categories.findIndex((c) => c.id === body.id);
        const j = i + (body.dir === 'up' ? -1 : 1);
        if (i < 0 || j < 0 || j >= m.categories.length) return;
        [m.categories[i], m.categories[j]] = [m.categories[j], m.categories[i]];
      });
      return send(res, 200, { menu: data });
    }
    case 'deleteCategory': {
      const { data } = await updateMenu((m) => {
        if (m.items.some((i) => i.cat === body.id)) throw new Error('category_not_empty');
        m.categories = m.categories.filter((c) => c.id !== body.id);
      });
      return send(res, 200, { menu: data });
    }
    case 'uploadImage': {
      const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(String(body.dataUrl || ''));
      if (!m) return send(res, 400, { error: 'bad_image' });
      const buf = Buffer.from(m[3], 'base64');
      if (buf.length > 3 * 1024 * 1024) return send(res, 400, { error: 'too_big' });
      const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
      const key = await saveImage(`img/${slug()}.${ext}`, buf, m[1]);
      return send(res, 200, { image: key });
    }

    // Price per km of delivery: admin and cashier.
    case 'setDeliveryPerKm': {
      const v = Math.min(100000, Math.max(0, Math.round(Number(body.value) || 0)));
      let old = 0;
      const { data } = await updateSettings((s) => {
        old = Number(s.deliveryPerKm) || 0;
        s.deliveryPerKm = v;
      });
      if (old !== v) await notifyMenuChange([{ kind: 'perKm', from: old, to: v }], actor);
      return send(res, 200, { settings: await getSettings(), deliveryPerKm: data.deliveryPerKm });
    }

    // ---------- settings & staff (admin only) ----------
    case 'saveSettings': {
      if (adminOnly()) return;
      const src = body.settings || {};
      const { data } = await updateSettings((s) => {
        for (const [k, def] of Object.entries(DEFAULT_SETTINGS)) {
          if (!(k in src)) continue;
          const v = src[k];
          if (Array.isArray(def)) continue; // lists (heroVideos) are not edited here
          if (k === 'deliveryPerKm') continue; // own action (setDeliveryPerKm), admin and cashier
          if (typeof def === 'boolean') s[k] = Boolean(v);
          else if (typeof def === 'number') s[k] = Math.max(0, Number(v) || 0);
          else if (k === 'cafeLat' || k === 'cafeLng') s[k] = v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
          else if (k === 'heroVideo') s[k] = mediaRef(v) || '';
          else if (k === 'sbpLink') s[k] = /^https:\/\/[^\s<>"]+$/i.test(String(v || '').trim()) ? String(v).trim().slice(0, 500) : '';
          else if (k === 'workFrom' || k === 'workTo') s[k] = /^\d{1,2}:\d{2}$/.test(String(v)) ? String(v).padStart(5, '0') : s[k];
          else s[k] = str(v, 300);
        }
      });
      return send(res, 200, { settings: data });
    }
    case 'report': {
      if (adminOnly()) return;
      const me = [...staff.admins, ...staff.cashiers].find((x) => x.id === Number(user.id));
      return send(res, 200, { text: await currentReport(me?.lang === 'uz' ? 'uz' : body.lang === 'uz' ? 'uz' : 'ru') });
    }
    case 'setCodes': {
      if (adminOnly()) return;
      let next;
      try {
        next = await setCodes({ admin: body.admin, cashier: body.cashier });
      } catch (e) {
        return send(res, 400, { error: e.message === 'same_code' ? 'same_code' : 'bad_code' });
      }
      // A browser admin's own session was signed with the old admin code: give a fresh one.
      const session = !userFromReq(req) && webRole === 'admin' ? makeSession('admin', next) : null;
      return send(res, 200, { codes: next, session });
    }
    case 'removeStaff': {
      if (adminOnly()) return;
      const id = Number(body.id);
      if (id === Number(user.id)) return send(res, 400, { error: 'self' });
      const { data } = await updateStaff((s) => {
        s.admins = s.admins.filter((x) => x.id !== id);
        s.cashiers = s.cashiers.filter((x) => x.id !== id);
        s.groups = s.groups.filter((x) => x.id !== id);
      });
      return send(res, 200, { staff: data });
    }
    case 'setStaffLang': {
      const id = Number(user.id);
      const lang = body.lang === 'uz' ? 'uz' : 'ru';
      const { data } = await updateStaff((s) => {
        for (const x of [...s.admins, ...s.cashiers]) if (x.id === id) x.lang = lang;
      });
      return send(res, 200, { staff: isAdmin ? data : null, lang });
    }
    case 'toggleNotify': {
      const id = Number(user.id);
      const { data } = await updateStaff((s) => {
        for (const x of [...s.admins, ...s.cashiers]) if (x.id === id) x.notify = x.notify === false;
      });
      return send(res, 200, {
        staff: isAdmin ? data : null,
        notify: [...data.admins, ...data.cashiers].find((x) => x.id === id)?.notify !== false,
      });
    }
    default:
      return send(res, 400, { error: 'unknown_action' });
  }
});
