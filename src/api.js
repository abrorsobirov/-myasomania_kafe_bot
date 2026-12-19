import { WA } from './tg.js';

async function req(path, { method = 'GET', body } = {}) {
  const headers = { 'X-Init-Data': WA?.initData || '' };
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

export const api = {
  menu: () => req('/api/menu'),
  myOrders: () => req('/api/order'),
  placeOrder: (body) => req('/api/order', { method: 'POST', body }),
  role: () => req('/api/admin'),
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
    headers: { 'X-Init-Data': WA?.initData || '' },
    multipart: file.size > 8 * 1024 * 1024,
    contentType: file.type || 'video/mp4',
    onUploadProgress: (e) => onProgress?.(Math.round(e.percentage)),
  });
  return r.url;
}
