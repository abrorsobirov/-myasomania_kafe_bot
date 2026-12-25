import { tg, escapeHtml } from './telegram.js';
import { getStaff, getSettings, notifyChats, updateOrder } from './data.js';

export const STATUS_RU = {
  new: '🆕 Новый',
  accepted: '✅ Принят',
  cooking: '👨‍🍳 Готовится',
  delivering: '🚗 В пути',
  ready: '🛍 Готов к выдаче',
  done: '🏁 Выполнен',
  canceled: '❌ Отменён',
};

const CUSTOMER = {
  created: {
    ru: (o) => `Спасибо! Ваш заказ <b>№${o.id}</b> получен. Мы скоро его подтвердим.`,
    uz: (o) => `Rahmat! <b>№${o.id}</b> buyurtmangiz qabul qilindi. Tez orada tasdiqlaymiz.`,
    en: (o) => `Thank you! Your order <b>#${o.id}</b> has been received. We will confirm it shortly.`,
  },
  accepted: {
    ru: (o) => `Заказ <b>№${o.id}</b> подтверждён и скоро будет готовиться.`,
    uz: (o) => `<b>№${o.id}</b> buyurtma tasdiqlandi.`,
    en: (o) => `Order <b>#${o.id}</b> is confirmed.`,
  },
  cooking: {
    ru: (o) => `👨‍🍳 Заказ <b>№${o.id}</b> готовится.`,
    uz: (o) => `👨‍🍳 <b>№${o.id}</b> buyurtma tayyorlanmoqda.`,
    en: (o) => `👨‍🍳 Order <b>#${o.id}</b> is being cooked.`,
  },
  delivering: {
    ru: (o) => `🚗 Заказ <b>№${o.id}</b> уже в пути к вам!`,
    uz: (o) => `🚗 <b>№${o.id}</b> buyurtma yo'lda!`,
    en: (o) => `🚗 Order <b>#${o.id}</b> is on the way!`,
  },
  ready: {
    ru: (o) => `🛍 Заказ <b>№${o.id}</b> готов. Можно забирать!`,
    uz: (o) => `🛍 <b>№${o.id}</b> buyurtma tayyor. Olib ketishingiz mumkin!`,
    en: (o) => `🛍 Order <b>#${o.id}</b> is ready for pickup!`,
  },
  done: {
    ru: (o) => `Спасибо, что выбрали «Мясомания №1»! Приятного аппетита 🙏`,
    uz: (o) => `«Мясомания №1»ni tanlaganingiz uchun rahmat! Yoqimli ishtaha 🙏`,
    en: (o) => `Thank you for choosing «Мясомания №1»! Enjoy your meal 🙏`,
  },
  canceled: {
    ru: (o) => `К сожалению, заказ <b>№${o.id}</b> отменён. Позвоните нам, если есть вопросы.`,
    uz: (o) => `Afsuski, <b>№${o.id}</b> buyurtma bekor qilindi. Savollar bo'lsa, qo'ng'iroq qiling.`,
    en: (o) => `Unfortunately, order <b>#${o.id}</b> was canceled. Please call us if you have questions.`,
  },
};

const rub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;

export function qtyLabel(unit, qty, grams) {
  if (unit === 'g100') return grams ? `${grams} г` : `${qty * 100} г`;
  if (unit === 'l') return `${qty} × 1 л`;
  return `${qty} шт`;
}

// Staff messages in Russian or Uzbek: each staff member / group picks a language (/til in the bot,
// or "Xabarlar tili" in the admin panel). Default: Russian.
export const STATUS_UZ = {
  new: '🆕 Yangi',
  accepted: '✅ Qabul qilindi',
  cooking: '👨‍🍳 Tayyorlanmoqda',
  delivering: "🚗 Yo'lda",
  ready: '🛍 Tayyor, olib ketishga',
  done: '🏁 Bajarildi',
  canceled: '❌ Bekor qilindi',
};
export const statusText = (status, lang) => (lang === 'uz' ? STATUS_UZ : STATUS_RU)[status] || status;

const ST = {
  ru: {
    newOrder: '🔔 <b>Новый заказ!</b>',
    order: 'Заказ', delivery: 'Доставка', pickup: 'Самовывоз', sum: 'Сумма', fee: 'Доставка', free: 'бесплатно', total: 'Итого',
    weigh: '⚖️ <i>Есть блюда на развес: укажите точный вес в приложении → Управление → Заказы.</i>',
    extra: '💰 Доплата клиента', back: '↩️ Вернуть клиенту', pay: 'Оплата', sbp: '📲 СБП (перевод)', cash: '💵 Наличные', paid: '✅ оплачено',
    phoneOk: '✅ номер подтверждён через Telegram',
    web: '🌐 <b>Заказ с сайта</b> — клиента нет в Telegram, номер не подтверждён. <b>Позвоните клиенту</b> и подтвердите заказ.',
    writeTg: 'написать в Telegram', map: 'Открыть на карте', km: 'км', dist: 'Расстояние', byGps: 'по геолокации клиента', byAddr: 'по адресу, примерно', byAddrStreet: 'по улице, примерно — дом не найден', far: (r) => `⚠️ <b>Дальше ${r} км</b> — решите, принимать ли заказ.`, noDist: '📏 Расстояние не определено — адрес не найден на карте. Уточните у клиента.', mapApprox: 'Адрес на карте', feeFlat: 'обычная цена: расстояние неизвестно, при необходимости уточните', freeFee: 'бесплатно (сумма заказа)', weighed: '⚖️ вес указан',
    accept: '✅ Принять', cancel: '❌ Отменить', cooking: '👨‍🍳 Готовится', send: '🚗 Отправить', ready: '🛍 Готов', done: '🏁 Выполнен',
  },
  uz: {
    newOrder: '🔔 <b>Yangi buyurtma tushdi!</b>',
    order: 'Buyurtma', delivery: 'Yetkazib berish', pickup: 'Olib ketish', sum: 'Summa', fee: 'Yetkazish', free: 'bepul', total: 'Jami',
    weigh: "⚖️ <i>Tortib sotiladigan taom bor: ilovada aniq vaznni kiriting → Boshqaruv → Buyurtmalar.</i>",
    extra: "💰 Mijoz qo'shimcha to'laydi", back: '↩️ Mijozga qaytarish', pay: "To'lov", sbp: "📲 SBP (o'tkazma)", cash: '💵 Naqd', paid: "✅ to'langan",
    phoneOk: '✅ raqam Telegram orqali tasdiqlangan',
    web: "🌐 <b>Saytdan buyurtma</b> — mijoz Telegram'da yo'q, raqami tasdiqlanmagan. <b>Mijozga qo'ng'iroq qilib</b>, buyurtmani tasdiqlang.",
    writeTg: "Telegram'da yozish", map: 'Xaritada ochish', km: 'km', dist: 'Masofa', byGps: 'mijoz joylashuvi bo\'yicha', byAddr: 'manzil bo\'yicha, taxminan', byAddrStreet: 'ko\'cha bo\'yicha, taxminan — uy topilmadi', far: (r) => `⚠️ <b>${r} km dan uzoq</b> — buyurtmani qabul qilish-qilmaslikni hal qiling.`, noDist: '📏 Masofa aniqlanmadi — manzil xaritada topilmadi. Mijozdan aniqlang.', mapApprox: 'Manzil xaritada', feeFlat: "odatiy narx: masofa noma'lum, kerak bo'lsa aniqlang", freeFee: 'tekin (buyurtma summasi)', weighed: '⚖️ vazn kiritildi',
    accept: '✅ Qabul qilish', cancel: '❌ Bekor qilish', cooking: '👨‍🍳 Tayyorlanmoqda', send: "🚗 Jo'natish", ready: '🛍 Tayyor', done: '🏁 Bajarildi',
  },
};
const stLang = (l) => (l === 'uz' ? 'uz' : 'ru');

export function staffText(o, lang = 'ru') {
  const L = ST[stLang(lang)];
  const lines = [];
  if (o.status === 'new') lines.push(L.newOrder);
  lines.push(`<b>${L.order} №${o.id}</b> · ${statusText(o.status, lang)}`);
  lines.push(o.type === 'delivery' ? `🚗 <b>${L.delivery}</b>` : `🛍 <b>${L.pickup}</b>`);
  if (o.source === 'web') lines.push(L.web);
  lines.push('');
  for (const it of o.items) {
    const was = it.grams && it.grams !== it.qty * 100 ? ` <s>${it.qty * 100} г</s>` : '';
    const nm = lang === 'uz' && it.nameUz ? it.nameUz : it.name;
    lines.push(`• ${escapeHtml(nm)} — ${qtyLabel(it.unit, it.qty, it.grams)}${was} = ${rub(it.sum)}`);
  }
  lines.push('');
  lines.push(`${L.sum}: ${rub(o.subtotal)}`);
  if (o.type === 'delivery') {
    const note = o.deliveryKmUnknown && o.deliveryFee ? ` <i>(${L.feeFlat})</i>` : '';
    lines.push(`${L.fee}: ${o.deliveryFee ? rub(o.deliveryFee) : L.free}${note}`);
  }
  lines.push(`<b>${L.total}: ${rub(o.total)}</b>`);
  if (o.needsWeigh && !o.weighed && !['done', 'canceled'].includes(o.status)) lines.push(L.weigh);
  if (o.paidTotal != null && o.paidTotal !== o.total) {
    const d = o.total - o.paidTotal;
    lines.push(d > 0 ? `${L.extra}: ${rub(d)}` : `${L.back}: ${rub(-d)}`);
  }
  lines.push(`${L.pay}: ${o.payment === 'sbp' ? L.sbp : L.cash}${o.paidTotal != null ? ` · ${L.paid} ${rub(o.paidTotal)}` : ''}`);
  lines.push('');
  lines.push(`👤 ${escapeHtml(o.customer.name)}`);
  lines.push(`📞 ${escapeHtml(o.customer.phone)}${o.customer.phoneVerified ? `  <i>${L.phoneOk}</i>` : ''}`);
  if (o.user?.username) lines.push(`✈️ @${escapeHtml(o.user.username)}`);
  else if (o.user?.id) lines.push(`✈️ <a href="tg://user?id=${o.user.id}">${L.writeTg}</a>`);
  if (o.type === 'delivery') {
    lines.push(`📍 ${escapeHtml(o.address)}`);
    if (o.distanceKm != null) {
      const how = o.distanceSource === 'address' ? (o.distanceExact ? L.byAddr : L.byAddrStreet) : L.byGps;
      const km = o.distanceKm < 10 ? o.distanceKm.toFixed(1).replace('.', ',') : Math.round(o.distanceKm);
      lines.push(`📏 ${L.dist}: <b>${o.distanceSource === 'address' ? '~' : ''}${km} ${L.km}</b> (${how})`);
      if (o.deliveryRadiusKm && o.distanceKm > o.deliveryRadiusKm) lines.push(L.far(o.deliveryRadiusKm));
    } else if (!o.location) {
      lines.push(L.noDist);
    }
    if (o.location) {
      const { lat, lng } = o.location;
      lines.push(`🗺 <a href="https://yandex.ru/maps/?pt=${lng},${lat}&z=17&l=map">${o.location.approx ? L.mapApprox : L.map}</a>`);
    }
  }
  if (o.comment) lines.push(`💬 ${escapeHtml(o.comment)}`);
  if (o.history?.length > 1) {
    const last = o.history[o.history.length - 1];
    if (last.by) lines.push('', `<i>${escapeHtml(last.by)}: ${last.status === 'weighed' ? L.weighed : statusText(last.status, lang)}</i>`);
  }
  return lines.join('\n');
}

export function staffButtons(o, lang = 'ru') {
  const L = ST[stLang(lang)];
  const b = (text, status) => ({ text, callback_data: `st:${o.id}:${status}` });
  const next = o.type === 'delivery' ? b(L.send, 'delivering') : b(L.ready, 'ready');
  const rows = [];
  switch (o.status) {
    case 'new':
      rows.push([b(L.accept, 'accepted'), b(L.cancel, 'canceled')]);
      break;
    case 'accepted':
      rows.push([b(L.cooking, 'cooking')]);
      rows.push([next, b(L.cancel, 'canceled')]);
      break;
    case 'cooking':
      rows.push([next, b(L.cancel, 'canceled')]);
      break;
    case 'delivering':
    case 'ready':
      rows.push([b(L.done, 'done')]);
      break;
    default:
      return { inline_keyboard: [] };
  }
  return { inline_keyboard: rows };
}

export async function notifyNewOrder(order) {
  const staff = await getStaff();
  const chats = notifyChats(staff);
  const sent = await Promise.all(
    chats.map(({ id, lang }) =>
      tg('sendMessage', {
        chat_id: id,
        text: staffText(order, lang),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: staffButtons(order, lang),
      }).then((r) => ({ r, id, lang }))
    )
  );
  const messages = sent
    .filter(({ r }) => r?.ok && r.result)
    .map(({ r, id, lang }) => ({ chatId: r.result.chat?.id ?? id, messageId: r.result.message_id, lang }));
  return { messages, chats: chats.length };
}

const PAY_NOW = {
  ru: (o, s) => `\n\nСумма к оплате: <b>${rub(o.total)}</b>\nПереведите по СБП на номер <b>${escapeHtml(s.sbpPhone)}</b>${s.sbpBank ? ` (${escapeHtml(s.sbpBank)}${s.sbpName ? ', ' + escapeHtml(s.sbpName) : ''})` : ''}.`,
  uz: (o, s) => `\n\nTo'lov summasi: <b>${rub(o.total)}</b>\nSBP orqali <b>${escapeHtml(s.sbpPhone)}</b> raqamiga o'tkazing${s.sbpBank ? ` (${escapeHtml(s.sbpBank)}${s.sbpName ? ', ' + escapeHtml(s.sbpName) : ''})` : ''}.`,
  en: (o, s) => `\n\nAmount to pay: <b>${rub(o.total)}</b>\nTransfer via SBP to <b>${escapeHtml(s.sbpPhone)}</b>${s.sbpBank ? ` (${escapeHtml(s.sbpBank)}${s.sbpName ? ', ' + escapeHtml(s.sbpName) : ''})` : ''}.`,
};

const ADJUSTED = {
  ru: { head: (o) => `⚖️ Заказ <b>№${o.id}</b> взвешен. Точный вес:`, total: 'Итого', extra: 'Доплата', back: 'Вернём вам' },
  uz: { head: (o) => `⚖️ <b>№${o.id}</b> buyurtma tortildi. Aniq vazn:`, total: 'Jami', extra: "Qo'shimcha to'lov", back: 'Sizga qaytariladi' },
  en: { head: (o) => `⚖️ Order <b>#${o.id}</b> has been weighed. Exact weight:`, total: 'Total', extra: 'Extra to pay', back: 'We will refund' },
};

export function customerLang(order) {
  return ['ru', 'uz', 'en'].includes(order.user?.lang) ? order.user.lang : 'ru';
}

const PAY_BTN = { ru: '💳 Оплатить по СБП', uz: "💳 SBP orqali to'lash", en: '💳 Pay via SBP' };
/** Inline "Pay" button with the cafe's SBP payment link, for an SBP order that is not paid yet. */
function payMarkup(order, settings, lang) {
  const link = String(settings?.sbpLink || '');
  if (order.payment !== 'sbp' || order.paidTotal != null || !/^https:\/\//i.test(link)) return undefined;
  return { inline_keyboard: [[{ text: PAY_BTN[lang], url: link }]] };
}

export async function notifyCustomer(order, kind, settings) {
  const set = CUSTOMER[kind];
  if (!set || !order.user?.id) return;
  const lang = customerLang(order);
  let text = set[lang](order);
  const reply_markup = kind === 'created' ? payMarkup(order, settings, lang) : undefined;
  await tg('sendMessage', { chat_id: order.user.id, text, parse_mode: 'HTML', ...(reply_markup ? { reply_markup } : {}) });
}

export async function notifyAdjusted(order, settings) {
  if (!order.user?.id) return; // website order: staff phone the customer
  const lang = customerLang(order);
  const L = ADJUSTED[lang];
  const name = (it) => escapeHtml(it.nameLocal || it.name);
  const lines = [L.head(order)];
  for (const it of order.items.filter((i) => i.unit === 'g100')) lines.push(`• ${name(it)} — ${qtyLabel(it.unit, it.qty, it.grams)}`);
  lines.push('', `${L.total}: <b>${rub(order.total)}</b>`);
  if (order.paidTotal != null && order.paidTotal !== order.total) {
    const d = order.total - order.paidTotal;
    lines.push(d > 0 ? `${L.extra}: <b>${rub(d)}</b>` : `${L.back}: <b>${rub(-d)}</b>`);
  }
  let text = lines.join('\n');
  if (order.payment === 'sbp' && order.paidTotal == null && settings?.sbpPhone) text += PAY_NOW[lang](order, settings);
  const reply_markup = payMarkup(order, settings, lang);
  await tg('sendMessage', { chat_id: order.user.id, text, parse_mode: 'HTML', ...(reply_markup ? { reply_markup } : {}) });
}

export async function refreshStaffMessages(order) {
  await Promise.all(
    (order.messages || []).map((m) =>
      tg('editMessageText', {
        chat_id: m.chatId,
        message_id: m.messageId,
        text: staffText(order, m.lang),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: staffButtons(order, m.lang),
      })
    )
  );
}

/** Changes order status, refreshes staff messages and informs the customer. */
export async function setOrderStatus(id, status, byName) {
  const { order, result } = await updateOrder(id, (o) => {
    if (o.status === status) return false;
    if (o.status === 'done' || o.status === 'canceled') return false;
    o.status = status;
    o.history ||= [];
    o.history.push({ status, at: new Date().toISOString(), by: byName || '' });
    return true;
  });
  if (!result) return { order, changed: false };
  await refreshStaffMessages(order);
  await notifyCustomer(order, status, await getSettings());
  return { order, changed: true };
}

// ---------- menu change alerts (who changed a price) ----------
const MC = {
  ru: { title: '💲 <b>Изменение меню</b>', admin: 'Админ', cashier: 'Кассир', price: 'цена', perKm: 'Доставка: цена за 1 км', added: 'добавлено блюдо', removed: 'удалено блюдо' },
  uz: { title: "💲 <b>Menyu o'zgardi</b>", admin: 'Admin', cashier: 'Kassir', price: 'narx', perKm: 'Yetkazish: 1 km narxi', added: "taom qo'shildi", removed: "taom o'chirildi" },
};
/**
 * changes: [{ kind: 'price'|'added'|'removed', name: {ru, uz}, from?, to? }]
 * Sent to every admin except the person who made the change.
 */
export async function notifyMenuChange(changes, actor) {
  if (!changes.length) return;
  const staff = await getStaff();
  const admins = staff.admins.filter((a) => a.id !== Number(actor.id));
  await Promise.all(
    admins.map((a) => {
      const lang = a.lang === 'uz' ? 'uz' : 'ru';
      const L = MC[lang];
      const who = `${actor.role === 'cashier' ? L.cashier : L.admin} ${escapeHtml(actor.name)}`;
      const rows = changes.map((c) => {
        const nm = escapeHtml((lang === 'uz' && c.name?.uz) || c.name?.ru || '');
        if (c.kind === 'perKm') return `• ${L.perKm}: <s>${rub(c.from)}</s> → <b>${rub(c.to)}</b>`;
        if (c.kind === 'price') return `• ${nm}: ${L.price} <s>${rub(c.from)}</s> → <b>${rub(c.to)}</b>`;
        if (c.kind === 'added') return `• ${L.added}: ${nm} — ${rub(c.to)}`;
        return `• ${L.removed}: ${nm}`;
      });
      const time = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date());
      return tg('sendMessage', { chat_id: a.id, text: `${L.title}\n${who} · ${time}\n\n${rows.join('\n')}`, parse_mode: 'HTML' }).catch(() => null);
    })
  );
}
