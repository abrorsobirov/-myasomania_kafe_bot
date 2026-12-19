// Data storage. On Vercel it uses a private Vercel Blob store
// (env BLOB_READ_WRITE_TOKEN). Locally, without the token, it falls back
// to JSON files in the .data folder so the app can be run without any cloud.
import fs from 'node:fs/promises';
import path from 'node:path';
import { put, get, list, del } from '@vercel/blob';

const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_DIR = path.join(process.cwd(), '.data');
export const isBlob = useBlob;

// The Blob store is public so photos and videos load straight from the CDN.
// Data files (menu, settings, orders) live under a long secret prefix (DATA_PREFIX),
// so their addresses cannot be guessed.
const ACCESS = process.env.BLOB_ACCESS === 'private' ? 'private' : 'public';
const PREFIX = useBlob ? (process.env.DATA_PREFIX || 'data-default') + '/' : '';
const k = (key) => PREFIX + key;

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const c of stream) chunks.push(typeof c === 'string' ? Buffer.from(c) : Buffer.from(c));
  return Buffer.concat(chunks);
}

/** Read JSON. Returns { data, etag } or null when missing. */
export async function readJSON(key) {
  if (!useBlob) {
    try {
      const raw = await fs.readFile(path.join(LOCAL_DIR, key), 'utf8');
      return { data: JSON.parse(raw), etag: String(raw.length) + ':' + raw.slice(-16) };
    } catch {
      return null;
    }
  }
  try {
    const res = await get(k(key), { access: ACCESS, useCache: false });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const buf = await streamToBuffer(res.stream);
    return { data: JSON.parse(buf.toString('utf8')), etag: res.blob?.etag };
  } catch (e) {
    if (e?.name === 'BlobNotFoundError' || /not.?found/i.test(String(e?.message))) return null;
    throw e;
  }
}

/** Write JSON. Pass etag to make it conditional (throws on conflict). */
export async function writeJSON(key, data, etag) {
  const body = JSON.stringify(data);
  if (!useBlob) {
    const file = path.join(LOCAL_DIR, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
    return;
  }
  await put(k(key), body, {
    access: ACCESS,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {}),
  });
}

/** Read-modify-write with retries on concurrent writes. */
export async function updateJSON(key, fallback, mutate) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await readJSON(key);
    const data = cur ? cur.data : typeof fallback === 'function' ? fallback() : structuredClone(fallback);
    const result = await mutate(data);
    try {
      await writeJSON(key, data, cur?.etag);
      return { data, result };
    } catch (e) {
      const conflict = e?.name === 'BlobPreconditionFailedError' || /precondition/i.test(String(e?.message));
      if (!conflict || attempt === 4) throw e;
      await new Promise((r) => setTimeout(r, 80 + Math.random() * 200));
    }
  }
}

export async function listKeys(prefix, limit = 1000) {
  if (!useBlob) {
    const dir = path.join(LOCAL_DIR, prefix);
    try {
      const files = await fs.readdir(dir);
      return files.map((f) => ({ pathname: prefix + f, uploadedAt: new Date() }));
    } catch {
      return [];
    }
  }
  const out = [];
  let cursor;
  do {
    const res = await list({ prefix: k(prefix), cursor, limit: Math.min(1000, limit - out.length) });
    out.push(...res.blobs.map((b) => ({ pathname: b.pathname.slice(PREFIX.length), uploadedAt: b.uploadedAt })));
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor && out.length < limit);
  return out;
}

export async function saveImage(key, buffer, contentType) {
  if (!useBlob) {
    const file = path.join(LOCAL_DIR, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, buffer);
    return key;
  }
  // returns a full public URL in the cloud, or a local key served by /api/img
  const r = await put('media/' + key.replace(/^img\//, ''), buffer, { access: ACCESS, addRandomSuffix: true, contentType });
  return r.url;
}

export async function readImage(key) {
  if (!useBlob) {
    try {
      return { buffer: await fs.readFile(path.join(LOCAL_DIR, key)), contentType: 'image/jpeg' };
    } catch {
      return null;
    }
  }
  try {
    const res = await get(key, { access: ACCESS });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return { buffer: await streamToBuffer(res.stream), contentType: res.blob?.contentType || 'image/jpeg' };
  } catch {
    return null;
  }
}

export async function removeKey(key) {
  if (!useBlob) {
    await fs.rm(path.join(LOCAL_DIR, key), { force: true });
    return;
  }
  try {
    await del(k(key));
  } catch {
    /* ignore */
  }
}
