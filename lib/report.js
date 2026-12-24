// Daily report for admins: orders, revenue (SBP / cash), top dishes, order list with addresses.
// Sent automatically REPORT_DELAY_MIN minutes after closing time (follows the working hours
// set in the admin panel), and on demand with /hisobot in the bot or in the admin panel.
import { getOrder, listOrderIds, getSettings, getStaff } from './data.js';
import { updateJSON } from './store.js';
import { tg, escapeHtml } from './telegram.js';

export const REPORT_DELAY_MIN = 10;
const DAY = 1440;

const toMin = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};

/** Local date/time parts of a moment in a time zone. */
function parts(ms, tz) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}
/** UTC ms of local midnight + minutes on the local date of `ms`, shifted by `dayShift` days. */
function localMoment(ms, tz, minutes, dayShift = 0) {
  const p = parts(ms, tz);
  const guess = Date.UTC(p.y, p.mo - 1, p.d + dayShift, 0, minutes);
  const q = parts(guess, tz);
  const offset = Date.UTC(q.y, q.mo - 1, q.d, q.h, q.mi) - guess; // tz offset at that moment
  return guess - offset;
}
const dateKey = (ms, tz) => {
  const p = parts(ms, tz);
  return `${p.y}-${String(p.mo).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
};

/** Business-day hours: open/close minutes and length (a day that closes after midnight is fine). */
function hours(s) {
  const from = toMin(s.workFrom);
  const to = toMin(s.workTo);
  if (from == null || to == null || from === to) return { from: 0, len: DAY };
  return { from, len: (to - from + DAY) % DAY };
}

/** The last business day that has already closed (plus the delay) by `now`. */
export function lastClosedDay(s, now = Date.now()) {
  const tz = s.timezone || 'Europe/Moscow';
  const { from, len } = hours(s);
  for (let shift = 0; shift >= -2; shift--) {
    const open = localMoment(now, tz, from, shift);
    const close = open + len * 60000;
    if (close + REPORT_DELAY_MIN * 60000 <= now) return { open, close, key: dateKey(open, tz), tz };
  }
  return null;
}

/** The business day running now (open → now), or the last closed one if the cafe is closed. */
export function currentDay(s, now = Date.now()) {
  const tz = s.timezone || 'Europe/Moscow';
  const { from, len } = hours(s);
  for (let shift = 1; shift >= -2; shift--) {
    const open = localMoment(now, tz, from, shift);
    if (open > now) continue;
    const close = open + len * 60000;
    return { open, close: Math.min(close, now), running: now < close, key: dateKey(open, tz), tz };
  }
  return lastClosedDay(s, now);
}

/** Orders created in [from, to). Orders are numbered in time order, so read newest first and stop early. */
export async function ordersBetween(from, to) {
  const ids = await listOrderIds('orders/', 1000);
  const out = [];
  for (let i = 0; i < ids.length; i += 25) {
    const batch = (await Promise.all(ids.slice(i, i + 25).map((id) => getOrder(id).catch(() => null)))).filter(Boolean);
    let older = false;
    for (const o of batch) {
      const t = Date.parse(o.createdAt);
      if (t >= from && t < to) out.push(o);
      if (t < from) older = true;
    }
    if (older) break;
  }
  return out.sort((a, b) => a.id - b.id);
}

const rub = (n) => `${Math.round(n || 0).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} ₽`;

const RT = {
  ru: { at: 'Отчёт на ', day: 'Отчёт за день', none: 'Заказов не было.', orders: 'Заказов', doneN: 'выполнено', canceledN: 'отменено', revenue: 'Выручка', sbp: 'СБП', cash: 'Наличные', delivery: 'Доставка', pickup: 'Самовывоз', avg: 'Средний чек', top: 'Топ блюд', kg: 'кг', pcs: 'шт', list: 'Заказы', pickupShort: 'самовывоз', cashShort: 'нал.', more: (n) => `… и ещё ${n} (см. «Управление → Заказы»)` },
  uz: { at: 'Hisobot, soat ', day: 'Kunlik hisobot', none: "Buyurtmalar bo'lmadi.", orders: 'Buyurtmalar', doneN: 'bajarildi', canceledN: 'bekor', revenue: 'Tushum', sbp: 'SBP', cash: 'Naqd', delivery: 'Yetkazish', pickup: 'Olib ketish', avg: "O'rtacha chek", top: 'Eng ko\'p sotilgan', kg: 'kg', pcs: 'dona', list: 'Buyurtmalar', pickupShort: 'olib ketish', cashShort: 'naqd', more: (n) => `… yana ${n} ta («Boshqaruv → Buyurtmalar»da)` },
};

export function reportText(day, orders, { partial = false, lang = 'ru' } = {}) {
  const T = RT[lang === 'uz' ? 'uz' : 'ru'];
  const uz = lang === 'uz';
  const tz = day.tz;
  const hm = (ms) => new Intl.DateTimeFormat('ru-RU', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  const dm = new Intl.DateTimeFormat('ru-RU', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(day.open));
  const live = orders.filter((o) => o.status !== 'canceled');
  const canceled = orders.length - live.length;
  const done = live.filter((o) => o.status === 'done').length;
  const amount = (o) => (o.paidTotal != null ? o.paidTotal : o.total) || 0;
  const sum = live.reduce((s, o) => s + amount(o), 0);
  const sbp = live.filter((o) => o.payment === 'sbp').reduce((s, o) => s + amount(o), 0);
  const cash = sum - sbp;
  const delivery = live.filter((o) => o.type === 'delivery').length;
  const fees = live.reduce((s, o) => s + (o.deliveryFee || 0), 0);

  const top = new Map();
  for (const o of live) for (const it of o.items || []) {
    const nm = (uz && it.nameUz) || it.name;
    const t = top.get(nm) || { name: nm, unit: it.unit, qty: 0, grams: 0, sum: 0 };
    if (it.unit === 'g100') t.grams += it.grams || it.qty * 100;
    else t.qty += it.qty;
    t.sum += it.sum || 0;
    top.set(nm, t);
  }
  const topList = [...top.values()].sort((a, b) => b.sum - a.sum).slice(0, 7);

  const L = [];
  L.push(`📊 <b>${partial ? T.at + hm(day.close) : T.day} · ${dm}</b>`);
  L.push(`<i>${hm(day.open)}–${partial ? hm(day.close) : hm(day.close)}</i>`);
  L.push('');
  if (!orders.length) {
    L.push(T.none);
    return L.join('\n');
  }
  L.push(`🧾 ${T.orders}: <b>${live.length}</b>${done !== live.length ? ` (${T.doneN} ${done})` : ''}${canceled ? ` · ${T.canceledN} ${canceled}` : ''}`);
  L.push(`💰 ${T.revenue}: <b>${rub(sum)}</b>`);
  L.push(`   ${T.sbp}: ${rub(sbp)} · ${T.cash}: ${rub(cash)}`);
  L.push(`🚗 ${T.delivery}: ${delivery}${fees ? ` (${rub(fees)})` : ''} · 🛍 ${T.pickup}: ${live.length - delivery}`);
  if (live.length) L.push(`📈 ${T.avg}: ${rub(sum / live.length)}`);
  if (topList.length) {
    L.push('');
    L.push(`<b>${T.top}</b>`);
    topList.forEach((t, i) => L.push(`${i + 1}. ${escapeHtml(t.name)} — ${t.unit === 'g100' ? `${(t.grams / 1000).toLocaleString('ru-RU')} ${T.kg}` : `${t.qty} ${T.pcs}`} · ${rub(t.sum)}`));
  }
  L.push('');
  L.push(`<b>${T.list}</b>`);
  const rows = orders.map((o) => {
    const where = o.type === 'delivery' ? `🚗 ${escapeHtml(o.address || '—')}` : `🛍 ${T.pickupShort}`;
    const pay = o.payment === 'sbp' ? T.sbp : T.cashShort;
    const st = o.status === 'canceled' ? ' ❌' : o.status === 'done' ? '' : ' ⏳';
    return `№${o.id} · ${hm(Date.parse(o.createdAt))} · ${rub(amount(o))} · ${pay}${st}\n   ${where}`;
  });
  // Telegram allows 4096 characters per message.
  let text = L.join('\n');
  let shown = 0;
  for (const r of rows) {
    if (text.length + r.length + 60 > 4000) break;
    text += '\n' + r;
    shown++;
  }
  if (shown < rows.length) text += '\n' + T.more(rows.length - shown);
  return text;
}

/** Report text for the running (or last) business day — used by /hisobot and the admin panel. */
export async function currentReport(lang = 'ru') {
  const s = await getSettings();
  const day = currentDay(s);
  const orders = await ordersBetween(day.open, day.close);
  return reportText(day, orders, { partial: Boolean(day.running), lang });
}

/** Called often (cron). Sends yesterday's/today's closed-day report once, to every admin. */
export async function sendDueReport(now = Date.now()) {
  const s = await getSettings();
  if (s.dailyReport === false) return { skipped: 'off' };
  const day = lastClosedDay(s, now);
  if (!day) return { skipped: 'no_day' };
  // Claim the day first so parallel calls send it only once.
  const { result: claimed } = await updateJSON('data/report-state.json', {}, (st) => {
    if (st.lastDay === day.key) return false;
    // Never send a report older than ~1 day (e.g. right after the feature is installed late).
    if (now - day.close > 20 * 3600000) {
      st.lastDay = day.key;
      return false;
    }
    st.lastDay = day.key;
    st.sentAt = new Date(now).toISOString();
    return true;
  });
  if (!claimed) return { skipped: 'sent', day: day.key };
  const [orders, staff] = await Promise.all([ordersBetween(day.open, day.close), getStaff()]);
  const texts = { ru: reportText(day, orders, { lang: 'ru' }), uz: reportText(day, orders, { lang: 'uz' }) };
  const seen = new Set();
  const admins = staff.admins.filter((a) => !seen.has(a.id) && seen.add(a.id));
  const ids = admins.map((a) => a.id);
  await Promise.all(
    admins.map((a) =>
      tg('sendMessage', { chat_id: a.id, text: texts[a.lang === 'uz' ? 'uz' : 'ru'], parse_mode: 'HTML', disable_web_page_preview: true }).catch(() => null)
    )
  );
  return { sent: ids.length, day: day.key, orders: orders.length };
}
