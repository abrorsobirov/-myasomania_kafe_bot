import { WA } from './tg.js';

export const getSession = () => {
  try {
    return localStorage.getItem('mm.session') || '';
  } catch {
    return '';
  }
};
export const setSession = (v) => {
  try {
    v ? localStorage.setItem('mm.session', v) : localStorage.removeItem('mm.session');
  } catch {
    /* ignore */
  }
};

async function req(path, { method = 'GET', body } = {}) {
  const headers = { 'X-Init-Data': WA?.initData || '' };
  const sess = getSession();
  if (sess) headers['X-Admin-Session'] = sess;
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try {
    data = await r.json();
  } catch {
    /* ignore */
  }
  if (!r.ok) {
    const err = new Error(data.message || data.error || 'request_failed');
    err.code = data.error;
    err.data = data;
    throw err;
  }
  return data;
}

// Website orders (no Telegram): the browser keeps [{id, token}] to see their status later.
const WEB_KEY = 'mm.webOrders';
export const webOrderTokens = () => {
  try {
    const v = JSON.parse(localStorage.getItem(WEB_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && x.id && x.token) : [];
  } catch {
    return [];
  }
};
export const saveWebOrder = (id, token) => {
  try {
    const list = [{ id, token }, ...webOrderTokens().filter((x) => x.id !== id)].slice(0, 20);
    localStorage.setItem(WEB_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
};

export const api = {
  menu: () => req('/api/menu'),
  myOrders: () => req('/api/order'),
  webOrders: () => {
    const list = webOrderTokens();
    if (!list.length) return Promise.resolve({ orders: [] });
    return req('/api/order?web=' + encodeURIComponent(list.map((x) => `${x.id}:${x.token}`).join(',')));
  },
  placeOrder: (body) => req('/api/order', { method: 'POST', body }),
  quote: ({ address, location }) => req('/api/order', { method: 'POST', body: { action: 'quote', address, location } }),
  myPhone: () => req('/api/order?phone=1'),
  verifyPhone: (response) => req('/api/order', { method: 'POST', body: { action: 'verifyPhone', response } }),
  role: () => req('/api/admin'),
  login: (password) => req('/api/admin', { method: 'POST', body: { action: 'login', password } }),
  admin: (action, payload = {}) => req('/api/admin', { method: 'POST', body: { action, ...payload } }),
};

export const imgUrl = (key) => (!key ? null : /^(https?:|\/)/.test(key) ? key : `/api/img?p=${encodeURIComponent(key)}`);

/** Uploads a video (or big file) straight to Vercel Blob. Returns its public URL. */
export async function uploadMedia(file, onProgress) {
  const { upload } = await import('@vercel/blob/client');
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
  const r = await upload(`media/video.${ext}`, file, {
    access: 'public',
    handleUploadUrl: '/api/upload',
    headers: { 'X-Init-Data': WA?.initData || '', ...(getSession() ? { 'X-Admin-Session': getSession() } : {}) },
    multipart: file.size > 8 * 1024 * 1024,
    contentType: file.type || 'video/mp4',
    onUploadProgress: (e) => onProgress?.(Math.round(e.percentage)),
  });
  return r.url;
}
