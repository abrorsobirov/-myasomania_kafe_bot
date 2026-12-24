// Telegram webhook: /start, staff registration (/admin, /kassir, /orders) and order buttons.
import { tg, webhookSecret, escapeHtml } from '../lib/telegram.js';
import { getStaff, updateStaff, roleOf, getOrder, getCodes, setCodes } from '../lib/data.js';
import { setOrderStatus, STATUS_RU } from '../lib/orders.js';
import { currentReport } from '../lib/report.js';
import { readBody } from '../lib/http.js';


function appUrl() {
  const host = process.env.APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '';
  return host.startsWith('http') ? host : `https://${host}`;
}

const WELCOME = {
  ru: { text: '🔥 <b>Мясомания №1</b> — кафе-бистро\n\nШашлык на мангале, плов, самса и домашние блюда. Халяль.\nНажмите кнопку ниже, чтобы открыть меню и оформить заказ.', btn: '🍽 Открыть меню' },
  uz: { text: "🔥 <b>Мясомания №1</b> — kafe-bistro\n\nMangalda shashlik, osh, somsa va uy taomlari. Halol.\nMenyuni ochish va buyurtma berish uchun quyidagi tugmani bosing.", btn: '🍽 Menyuni ochish' },
  en: { text: '🔥 <b>Мясомания №1</b> — cafe-bistro\n\nGrilled shashlik, plov, samsa and home-style dishes. Halal.\nTap the button below to open the menu and place an order.', btn: '🍽 Open menu' },
};

function langOf(from) {
  const c = String(from?.language_code || '').slice(0, 2);
  if (c === 'uz') return 'uz';
  if (c === 'en') return 'en';
  return 'ru';
}
const fullName = (u) => [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.username || String(u?.id);

async function reply(chatId, text, extra = {}) {
  return tg('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', ...extra });
}

async function onMessage(msg) {
  const text = String(msg.text || '').trim();
  const chat = msg.chat;
  const from = msg.from;
  const [rawCmd, ...args] = text.split(/\s+/);
  const cmd = rawCmd.toLowerCase().replace(/@\w+$/, '');
  const arg = args.join(' ');
  const isPrivate = chat.type === 'private';

  if (cmd === '/start' || cmd === '/menu' || (isPrivate && !cmd.startsWith('/'))) {
    if (!isPrivate) return;
    const w = WELCOME[langOf(from)];
    const markup = { inline_keyboard: [[{ text: w.btn, web_app: { url: appUrl() } }]] };
    const r = await tg('sendPhoto', { chat_id: chat.id, photo: `${appUrl()}/welcome.jpg`, caption: w.text, parse_mode: 'HTML', reply_markup: markup });
    if (r.ok) return r;
    return reply(chat.id, w.text, { reply_markup: markup });
  }

  if (cmd === '/admin' || cmd === '/kassir' || cmd === '/cashier') {
    if (!isPrivate) return reply(chat.id, 'Эту команду нужно отправить боту в личные сообщения.');
    const wantAdmin = cmd === '/admin';
    const codes = await getCodes();
    const code = wantAdmin ? codes.admin : codes.cashier;
    if (!code || arg !== code) return reply(chat.id, '⛔️ Неверный код.');
    await updateStaff((s) => {
      s.admins = s.admins.filter((x) => x.id !== from.id);
      s.cashiers = s.cashiers.filter((x) => x.id !== from.id);
      const rec = { id: from.id, name: fullName(from), username: from.username || '', notify: true, since: new Date().toISOString() };
      (wantAdmin ? s.admins : s.cashiers).push(rec);
    });
    return reply(
      chat.id,
      wantAdmin
        ? '✅ Вы — <b>администратор</b>.\n\nНовые заказы будут приходить сюда. Откройте меню кнопкой ниже — внизу появится раздел «Управление».'
        : '✅ Вы — <b>кассир</b>.\n\nНовые заказы будут приходить сюда. Откройте меню кнопкой ниже — внизу появится раздел «Управление».',
      { reply_markup: { inline_keyboard: [[{ text: '⚙️ Открыть', web_app: { url: appUrl() } }]] } }
    );
  }

  if (cmd === '/hisobot' || cmd === '/otchet' || cmd === '/report') {
    if (roleOf(await getStaff(), from.id) !== 'admin') return reply(chat.id, '⛔️ Отчёт доступен только администратору.');
    if (!isPrivate) return reply(chat.id, 'Эту команду нужно отправить боту в личные сообщения.');
    return reply(chat.id, await currentReport());
  }

  // Change login codes (admins only): /kod  ·  /kod admin NEW  ·  /kod kassir NEW
  if (cmd === '/kod' || cmd === '/code' || cmd === '/codes') {
    if (!isPrivate) return reply(chat.id, 'Эту команду нужно отправить боту в личные сообщения.');
    if (roleOf(await getStaff(), from.id) !== 'admin') return reply(chat.id, '⛔️ Только администратор может менять коды.');
    const [who, ...rest] = arg.split(/\s+/).filter(Boolean);
    const value = rest.join(' ');
    const key = /^(admin|админ)$/i.test(who || '') ? 'admin' : /^(kassir|кассир|cashier|kassa|касса)$/i.test(who || '') ? 'cashier' : null;
    if (!key || !value) {
      const c = await getCodes();
      return reply(
        chat.id,
        '🔑 <b>Коды входа</b>\n\n' +
          `Админ: <code>${escapeHtml(c.admin)}</code>\nКассир: <code>${escapeHtml(c.cashier)}</code>\n\n` +
          'Сменить код:\n<code>/kod admin НОВЫЙ_КОД</code>\n<code>/kod kassir НОВЫЙ_КОД</code>\n\n' +
          'Код: от 6 символов, без пробелов. Уже добавленные сотрудники остаются — лишних удалите в «Управление → Сотрудники».'
      );
    }
    tg('deleteMessage', { chat_id: chat.id, message_id: msg.message_id }); // hide the new code from the chat
    try {
      const c = await setCodes({ [key]: value });
      return reply(
        chat.id,
        `✅ Код ${key === 'admin' ? 'администратора' : 'кассира'} изменён.\n\n` +
          `Админ: <code>${escapeHtml(c.admin)}</code>\nКассир: <code>${escapeHtml(c.cashier)}</code>\n\n` +
          'Старый код больше не работает (вход на сайте по старому коду тоже закрыт).'
      );
    } catch (e) {
      return reply(chat.id, e.message === 'same_code' ? '⛔️ Коды админа и кассира должны отличаться.' : '⛔️ Код должен быть от 6 до 40 символов, без пробелов.');
    }
  }

  if (cmd === '/orders' || cmd === '/zakazy') {
    if (isPrivate) return reply(chat.id, 'Добавьте бота в группу сотрудников и отправьте эту команду там: <code>/orders КОД_АДМИНА</code>');
    const { admin: adminCode } = await getCodes();
    if (!adminCode || arg !== adminCode) return reply(chat.id, '⛔️ Неверный код.');
    await updateStaff((s) => {
      s.groups = s.groups.filter((g) => g.id !== chat.id);
      s.groups.push({ id: chat.id, name: chat.title || 'Группа' });
    });
    tg('deleteMessage', { chat_id: chat.id, message_id: msg.message_id });
    return reply(chat.id, '✅ Новые заказы теперь будут приходить в эту группу.');
  }

  if (cmd === '/stop') {
    await updateStaff((s) => {
      if (isPrivate) {
        s.admins = s.admins.filter((x) => x.id !== from.id);
        s.cashiers = s.cashiers.filter((x) => x.id !== from.id);
      } else {
        if (roleOf(s, from.id) !== 'admin') return;
        s.groups = s.groups.filter((g) => g.id !== chat.id);
      }
    });
    return reply(chat.id, isPrivate ? 'Вы больше не сотрудник в боте.' : 'Группа больше не получает заказы.');
  }
}

async function onCallback(cb) {
  const m = /^st:(\d+):(\w+)$/.exec(cb.data || '');
  if (!m) return tg('answerCallbackQuery', { callback_query_id: cb.id });
  const staff = await getStaff();
  const role = roleOf(staff, cb.from.id);
  const inStaffGroup = staff.groups.some((g) => g.id === cb.message?.chat?.id);
  if (!role && !inStaffGroup) {
    return tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Нет доступа', show_alert: true });
  }
  const id = Number(m[1]);
  const status = m[2];
  if (!STATUS_RU[status] || !(await getOrder(id))) {
    return tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Заказ не найден' });
  }
  const { changed } = await setOrderStatus(id, status, fullName(cb.from));
  return tg('answerCallbackQuery', {
    callback_query_id: cb.id,
    text: changed ? `№${id}: ${STATUS_RU[status]}` : 'Статус уже изменён',
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).send('ok');
  if (req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) return res.status(401).send('no');
  const update = await readBody(req);
  try {
    if (update.message) await onMessage(update.message);
    else if (update.callback_query) await onCallback(update.callback_query);
  } catch (e) {
    console.error('bot error', e);
  }
  res.status(200).send('ok');
}

