import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

/** Serveert client/ op / en shared/ op /shared/. Verder niets. */
export async function serveStatic(pathname, res) {
  let path;
  try { path = normalize(decodeURIComponent(pathname)); } catch { path = '/404'; }
  if (path === sep) path = '/index.html';
  const file = path.startsWith(sep + 'shared' + sep) ? join(root, path) : join(root, 'client', path);
  const type = TYPES[extname(file)];
  try {
    if (!type || path.includes('..') || path.includes('.test.')) throw new Error('404');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(body);
  } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Niet gevonden'); }
}
