// Local runner: serves the built app (dist/) and the /api functions
// the same way Vercel does. Usage: npm run build:web && npm run local
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PORT = Number(process.env.PORT || 3000);
const root = process.cwd();
const dist = path.join(root, 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

function wrapRes(res) {
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (o) => {
    if (!res.getHeader('content-type')) res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(o));
  };
  res.send = (b) => res.end(b);
  return res;
}

http
  .createServer(async (req, res) => {
    wrapRes(res);
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice(5).replace(/[^\w-]/g, '');
      const file = path.join(root, 'api', name + '.js');
      try {
        const mod = await import(pathToFileURL(file).href);
        req.query = Object.fromEntries(url.searchParams);
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          req.body = raw ? JSON.parse(raw) : {};
        } catch {
          req.body = raw;
        }
        return await mod.default(req, res);
      } catch (e) {
        console.error(e);
        return res.status(e.code === 'ERR_MODULE_NOT_FOUND' ? 404 : 500).json({ error: String(e.message) });
      }
    }
    let p = path.join(dist, decodeURIComponent(url.pathname));
    if (!p.startsWith(dist)) return res.status(403).end();
    try {
      if ((await fs.stat(p)).isDirectory()) p = path.join(p, 'index.html');
    } catch {
      p = path.join(dist, 'index.html');
    }
    try {
      const buf = await fs.readFile(p);
      res.setHeader('content-type', TYPES[path.extname(p)] || 'application/octet-stream');
      res.end(buf);
    } catch {
      res.status(404).end('not found');
    }
  })
  .listen(PORT, () => console.log(`Local: http://localhost:${PORT}`));
