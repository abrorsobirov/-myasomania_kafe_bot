import crypto from 'node:crypto';

export const BOT_TOKEN = process.env.BOT_TOKEN || '';

export function webhookSecret() {
  return crypto.createHash('sha256').update('webhook:' + BOT_TOKEN).digest('hex').slice(0, 48);
}

export async function tg(method, params = {}) {
  if (!BOT_TOKEN) return { ok: false, description: 'BOT_TOKEN is not set' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    const j = await r.json();
    if (!j.ok) console.warn('[tg]', method, j.description);
    return j;
  } catch (e) {
    console.warn('[tg]', method, e?.message);
    return { ok: false, description: String(e?.message) };
  }
}

/**
 * Validates Telegram Mini App initData (HMAC-SHA256, see core.telegram.org/bots/webapps).
 * Returns the user object or null.
 */
export function verifyInitData(initData, maxAgeSec = 7 * 24 * 3600) {
  if (!initData || !BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheck).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    return JSON.parse(params.get('user') || 'null');
  } catch {
    return null;
  }
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

/**
 * Verifies the signed `response` string of Telegram.WebApp.requestContact (same signature as initData).
 * Returns { phone, userId } of the shared contact, or null.
 */
export function verifyContactResponse(raw, maxAgeSec = 3600) {
  if (!raw || !BOT_TOKEN) return null;
  const params = new URLSearchParams(String(raw));
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheck).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    const c = JSON.parse(params.get('contact') || 'null');
    if (!c?.phone_number || !c.user_id) return null;
    return { phone: String(c.phone_number), userId: Number(c.user_id) };
  } catch {
    return null;
  }
}
