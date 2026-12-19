// Password login for the admin panel in a normal browser (outside Telegram).
import crypto from 'node:crypto';

const SECRET = () => 'session:' + (process.env.BOT_TOKEN || 'dev') + (process.env.DATA_PREFIX || '');
const sign = (s) => crypto.createHmac('sha256', SECRET()).update(s).digest('base64url');

export function passwordRole(password) {
  const p = String(password || '');
  if (process.env.ADMIN_CODE && p === process.env.ADMIN_CODE) return 'admin';
  if (process.env.CASHIER_CODE && p === process.env.CASHIER_CODE) return 'cashier';
  return null;
}

export function makeSession(role, days = 30) {
  const body = `${role}.${Date.now() + days * 864e5}`;
  return `${body}.${sign(body)}`;
}

/** Role from the X-Admin-Session header, or null. */
export function sessionRole(req) {
  const t = String(req.headers['x-admin-session'] || '');
  const [role, exp, sig] = t.split('.');
  if (!role || !exp || !sig) return null;
  const body = `${role}.${exp}`;
  const good = sign(body);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  if (Number(exp) < Date.now()) return null;
  return role === 'admin' || role === 'cashier' ? role : null;
}
