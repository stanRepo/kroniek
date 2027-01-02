import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './app.js';
import { claudeDm } from './dm/claude.js';
import { createDm } from './dm/index.js';
import { fileStorage } from './storage/files.js';

async function start(t, extra = {}) {
  const dataDir = extra.dataDir ?? await mkdtemp(join(tmpdir(), 'kroniek-'));
  const app = createApp({ dataDir, secret: 'test', inviteCode: '', apiKey: '', dailyTurns: 50, maxTables: 5, ...extra });
  app.http.listen(0); await once(app.http, 'listening');
  let closed;
  const close = () => (closed ??= app.close());
  t.after(async () => { await close(); await rm(dataDir, { recursive: true, force: true }); });
  return { port: app.http.address().port, close, dataDir };
}
async function connect(port, hello = {}) {
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const seen = [], waiting = [];
  ws.onmessage = (e) => { seen.push(JSON.parse(e.data)); waiting.splice(0).forEach((f) => f()); };
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const c = {
    send: (m) => ws.send(JSON.stringify(m)),
    intent: (intent) => c.send({ t: 'intent', intent }),
    async until(fn) { for (;;) { const i = seen.findIndex(fn); if (i >= 0) return seen.splice(0, i + 1).at(-1); await new Promise((r) => waiting.push(r)); } },
  };
  c.send({ t: 'hello', table: 'proef', ...hello });
  return c;
}
const opt = { timeout: 5000 };

const answers = { naam: 'Mira', leeftijd: '31', thuis: 'bovenwoning', werk: 'verpleegkundige', bellen: 'mijn broer', nooit: 'verraden', ver: 'ver' };

test('twee spelers, één wereld, ieder alleen zijn eigen kennis', opt, async (t) => {
  const { port } = await start(t);
  const a = await connect(port), b = await connect(port);
  await a.until((m) => m.t === 'welcome'); await b.until((m) => m.t === 'welcome');
  a.intent({ type: 'start', answers });
  b.intent({ type: 'start', answers: { ...answers, naam: 'Bram', bellen: 'mijn zus' } });
  await a.until((m) => m.t === 'state' && m.state.me?.quest && m.state.others.length === 1);
  for (let at = 0; at < 4; at++) a.intent({ type: 'choose', at, option: 1 });
  await a.until((m) => m.t === 'state' && m.state.me?.quest === null);
  a.intent({ type: 'quest', route: 'gewaagd' });
  const mine = await a.until((m) => m.t === 'state' && m.state.me?.quest?.title === 'Proefquest');
  assert.equal(mine.state.me.points, 7);
  b.intent({ type: 'chat', text: 'hallo' });
  const his = await b.until((m) => m.t === 'state' && m.state.chat.length);
  assert.ok(!JSON.stringify(his).includes('Proefquest')); assert.ok(!JSON.stringify(his).includes('mijn broer')); assert.ok(!JSON.stringify(mine).includes('GEHEIME'));
});

test('speler keert terug na herstart, alleen met geldig token', opt, async (t) => {
  const one = await start(t);
  const a = await connect(one.port);
  const w = await a.until((m) => m.t === 'welcome');
  a.intent({ type: 'start', answers });
  await a.until((m) => m.t === 'state'); await one.close();
  const two = await start(t, { dataDir: one.dataDir });
  const back = await (await connect(two.port, { playerId: w.playerId, token: w.token })).until((m) => m.t === 'welcome');
  assert.equal(back.state.me.name, 'Mira');
  const thief = await (await connect(two.port, { playerId: w.playerId, token: 'fout' })).until((m) => m.t === 'welcome');
  assert.notEqual(thief.playerId, w.playerId);
});

test('uitnodigingscode houdt vreemden buiten en mag opnieuw geprobeerd', opt, async (t) => {
  const { port } = await start(t, { inviteCode: 'geheim' });
  const a = await connect(port);
  assert.equal((await a.until((m) => m.t === 'error')).code, 'invite');
  a.send({ t: 'hello', table: 'proef', code: 'geheim' });
  await a.until((m) => m.t === 'welcome');
});

test('bestanden buiten client en shared blijven dicht', opt, async (t) => {
  const { port } = await start(t);
  assert.equal((await fetch(`http://localhost:${port}/`)).status, 200);
  for (const p of ['/package.json', '/..%2fpackage.json', '/shared/..%2f..%2fpackage.json', '/server/index.js', '/%E0']) {
    assert.equal((await fetch(`http://localhost:${port}${p}`)).status, 404, p);
  }
});

test('dagbudget', () => {
  const dm = createDm({ apiKey: '', dailyTurns: 1 });
  assert.equal(dm.takeTurn(0), true); assert.equal(dm.takeTurn(1), false); assert.equal(dm.takeTurn(864e5), true);
});

test('Claude wordt één keer opnieuw gevraagd bij drukte, niet bij een foute sleutel', async () => {
  const make = (codes) => { let n = 0; return { n: () => n, ask: claudeDm({ apiKey: 'k', model: 'm', retryMs: 1, fetch: async () => { const c = codes[n++]; return { ok: c === 200, status: c, text: async () => '', json: async () => ({ content: [{ type: 'thinking' }, { type: 'text', text: 'ok' }] }) }; } }) }; };
  const busy = make([529, 200]); assert.equal(await busy.ask('s', 'p'), 'ok');
  const bad = make([401, 200]); await assert.rejects(bad.ask('s', 'p')); assert.equal(bad.n(), 1);
});

test('flush wacht op openstaande schrijfacties', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'kroniek-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const storage = fileStorage(dir);
  for (let i = 1; i <= 20; i++) storage.save('a', { i });
  await storage.flush();
  assert.deepEqual(await storage.load('a'), { i: 20 });
});
