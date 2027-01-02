import { createServer } from 'node:http';
import { createDm } from './dm/index.js';
import { attachSockets } from './socket.js';
import { serveStatic } from './static.js';
import { createStorage } from './storage/index.js';
import { createTables } from './tables.js';

export function createApp(config, { storage = createStorage(config), dm = createDm(config) } = {}) {
  const tables = createTables({ storage, dm, maxTables: config.maxTables });
  const http = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (pathname === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, dm: dm.mode, storage: storage.kind }));
    serveStatic(pathname, res);
  });
  const wss = attachSockets(http, { tables, config });

  /** Stopt verbindingen en wacht tot alle werelden zijn weggeschreven. */
  async function close() {
    for (const ws of wss.clients) ws.terminate();
    wss.close();
    await new Promise((done) => http.close(done));
    await storage.flush();
    await storage.close();
  }
  return { http, wss, dm, storage, close };
}
