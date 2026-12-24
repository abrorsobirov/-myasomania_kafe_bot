// Password login for the admin panel in a normal browser (outside Telegram).
// A session is signed together with the current code of its role, so changing a code
// logs out every browser that logged in with the old one.
import crypto from 'node:crypto';

const SECRET = () => 'session:' + (process.env.BOT_TOKEN || 'dev') + (process.env.DATA_PREFIX || '');
const sign = (s) => crypto.createHmac('sha256', SECRET()).update(s).digest('base64url');

/** codes: { admin, cashier } from getCodes(). */
export function passwordRole(password, codes) {
  const p = String(password || '');
  if (codes.admin && p === codes.admin) return 'admin';
  if (codes.cashier && p === codes.cashier) return 'cashier';
  return null;
}

export function makeSession(role, codes, days = 30) {
  const body = `${role}.${Date.now() + days * 864e5}`;
  return `${body}.${sign(body + '|' + (codes[role] || ''))}`;
}

/** Role from the X-Admin-Session header, or null. */
export function sessionRole(req, codes) {
  const t = String(req.headers['x-admin-session'] || '');
  const [role, exp, sig] = t.split('.');
  if (!role || !exp || !sig) return null;
  if (role !== 'admin' && role !== 'cashier') return null;
  const body = `${role}.${exp}`;
  const good = sign(body + '|' + (codes[role] || ''));
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  if (Number(exp) < Date.now()) return null;
  return role;
}
