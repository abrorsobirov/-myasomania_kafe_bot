import { tg, escapeHtml } from './telegram.js';
import { getStaff, notifyChats, updateOrder } from './data.js';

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

export function qtyLabel(unit, qty) {
  if (unit === 'g100') return `${qty * 100} г`;
  if (unit === 'l') return `${qty} × 1 л`;
  return `${qty} шт`;
}

export function staffText(o) {
  const lines = [];
  lines.push(`<b>Заказ №${o.id}</b> · ${STATUS_RU[o.status] || o.status}`);
  lines.push(o.type === 'delivery' ? '🚗 <b>Доставка</b>' : '🛍 <b>Самовывоз</b>');
  lines.push('');
  for (const it of o.items) {
    lines.push(`• ${escapeHtml(it.name)} — ${qtyLabel(it.unit, it.qty)} = ${rub(it.sum)}`);
  }
  lines.push('');
  lines.push(`Сумма: ${rub(o.subtotal)}`);
  if (o.type === 'delivery') lines.push(`Доставка: ${o.deliveryFee ? rub(o.deliveryFee) : 'бесплатно'}`);
  lines.push(`<b>Итого: ${rub(o.total)}</b>`);
  lines.push(`Оплата: ${o.payment === 'sbp' ? '📲 СБП (перевод)' : '💵 Наличные'}`);
  lines.push('');
  lines.push(`👤 ${escapeHtml(o.customer.name)}`);
  lines.push(`📞 ${escapeHtml(o.customer.phone)}`);
  if (o.user?.username) lines.push(`✈️ @${escapeHtml(o.user.username)}`);
  else if (o.user?.id) lines.push(`✈️ <a href="tg://user?id=${o.user.id}">написать в Telegram</a>`);
  if (o.type === 'delivery') {
    lines.push(`📍 ${escapeHtml(o.address)}`);
    if (o.location) {
      const { lat, lng } = o.location;
      const d = o.distanceKm != null ? ` (${o.distanceKm.toFixed(1)} км)` : '';
      lines.push(`🗺 <a href="https://yandex.ru/maps/?pt=${lng},${lat}&z=17&l=map">Открыть на карте</a>${d}`);
    }
  }
  if (o.comment) lines.push(`💬 ${escapeHtml(o.comment)}`);
  if (o.history?.length > 1) {
    const last = o.history[o.history.length - 1];
    if (last.by) lines.push('', `<i>${escapeHtml(last.by)}: ${STATUS_RU[last.status] || last.status}</i>`);
  }
  return lines.join('\n');
}

export function staffButtons(o) {
  const b = (text, status) => ({ text, callback_data: `st:${o.id}:${status}` });
  const rows = [];
  switch (o.status) {
    case 'new':
      rows.push([b('✅ Принять', 'accepted'), b('❌ Отменить', 'canceled')]);
      break;
    case 'accepted':
      rows.push([b('👨‍🍳 Готовится', 'cooking')]);
      rows.push([o.type === 'delivery' ? b('🚗 Отправить', 'delivering') : b('🛍 Готов', 'ready'), b('❌ Отменить', 'canceled')]);
      break;
    case 'cooking':
      rows.push([o.type === 'delivery' ? b('🚗 Отправить', 'delivering') : b('🛍 Готов', 'ready'), b('❌ Отменить', 'canceled')]);
      break;
    case 'delivering':
    case 'ready':
      rows.push([b('🏁 Выполнен', 'done')]);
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
    chats.map((chat_id) =>
      tg('sendMessage', {
        chat_id,
        text: staffText(order),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: staffButtons(order),
      })
    )
  );
  const messages = sent.filter((r) => r.ok).map((r) => ({ chatId: r.result.chat.id, messageId: r.result.message_id }));
  return { messages, chats: chats.length };
}

export async function notifyCustomer(order, kind) {
  const set = CUSTOMER[kind];
  if (!set || !order.user?.id) return;
  const lang = set[order.user.lang] ? order.user.lang : 'ru';
  await tg('sendMessage', { chat_id: order.user.id, text: set[lang](order), parse_mode: 'HTML' });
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
  await Promise.all(
    (order.messages || []).map((m) =>
      tg('editMessageText', {
        chat_id: m.chatId,
        message_id: m.messageId,
        text: staffText(order),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: staffButtons(order),
      })
    )
  );
  await notifyCustomer(order, status);
  return { order, changed: true };
}
