import { readImage } from '../lib/store.js';

export default async function handler(req, res) {
  const p = String(req.query.p || '');
  if (!/^img\/[\w.\-]+$/.test(p)) return res.status(400).end('bad path');
  const img = await readImage(p);
  if (!img) return res.status(404).end('not found');
  res.setHeader('Content-Type', img.contentType);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.status(200).send(img.buffer);
}
