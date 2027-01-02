import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTables } from '../tables.js';
import { fileStorage } from './files.js';
import { CONFLICT, createStorage } from './index.js';
import { postgresStorage } from './postgres.js';

// Zet TEST_DATABASE_URL om ook Postgres te testen. In CI staat hij altijd aan.
const url = process.env.TEST_DATABASE_URL;
const pg = { skip: url ? false : 'TEST_DATABASE_URL ontbreekt', timeout: 20_000 };
const name = () => 'test-' + randomUUID().slice(0, 8);

const kinds = {
  bestanden: { opt: {}, async open(t) { const dir = await mkdtemp(join(tmpdir(), 'kroniek-')); t.after(() => rm(dir, { recursive: true, force: true })); return () => fileStorage(dir); } },
  postgres: { opt: pg, async open() { return () => postgresStorage(url); } },
};

for (const [kind, { opt, open }] of Object.entries(kinds)) {
  test(`${kind}: onbekende wereld is null, bewaarde wereld overleeft een herstart`, opt, async (t) => {
    const make = await open(t), code = name(), state = { naam: `O'Brien "x" \u0000 🌍`, lijst: [1, { a: null }] };
    const one = make();
    await one.ready();
    assert.equal(await one.load(code), null);
    await one.save(code, state);
    await one.save(code, { ...state, dag: 2 });
    await one.flush(); await one.close();
    const two = make();
    assert.deepEqual(await two.load(code), { ...state, dag: 2 });
    assert.equal(await two.load(name()), null);
    await two.close();
  });

  test(`${kind}: snel achter elkaar bewaren houdt de laatste, flush wacht daarop`, opt, async (t) => {
    const make = await open(t), a = name(), b = name(), s = make();
    for (let i = 1; i <= 20; i++) { s.save(a, { i }); s.save(b, { i: -i }); }
    await s.flush();
    assert.deepEqual([await s.load(a), await s.load(b)], [{ i: 20 }, { i: -20 }]);
    await s.close();
  });
}

test('postgres: een oude server overschrijft geen nieuwere wereld', pg, async (t) => {
  const code = name(), old = postgresStorage(url), fresh = postgresStorage(url);
  t.after(() => Promise.all([old.close(), fresh.close()]));
  await old.load(code); await old.save(code, { n: 1 });
  await fresh.load(code); await fresh.save(code, { n: 2 });
  await assert.rejects(old.save(code, { n: 3 }), { code: CONFLICT });
  assert.deepEqual(await old.load(code), { n: 2 });
  await old.save(code, { n: 4 });
  assert.deepEqual(await fresh.load(code), { n: 4 });
});

test('postgres: na een storing gaat de nieuwste toestand alsnog mee bij flush', async () => {
  let down = true; const written = [];
  const sql = async (parts, ...values) => {
    if (down) throw new Error('weg');
    if (parts[0].includes('to_regclass')) return [{ present: true }];
    written.push(JSON.parse(values[1])); return [{}];
  };
  const s = postgresStorage('', { sql, retryMs: 1 });
  await assert.rejects(s.save('a', { n: 1 }), /weg/);
  down = false;
  await s.flush();
  assert.deepEqual(written, [{ n: 1 }]);
});

test('bij een conflict laat de server de wereld los en laadt hem opnieuw', async () => {
  let loads = 0;
  const storage = { load: async () => { loads++; return null; }, save: async () => { throw Object.assign(new Error('x'), { code: CONFLICT }); } };
  const tables = createTables({ storage, dm: {}, maxTables: 1 });
  const table = await tables.open('a');
  const seen = [];
  table.listeners.add((s) => seen.push(s));
  table.transact(() => [{ type: 'worldReset' }]);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(seen.at(-1), null);
  assert.throws(() => table.transact(() => []), /opnieuw geladen/);
  assert.notEqual(await tables.open('a'), table);
  assert.equal(loads, 2);
});

test('DATABASE_URL kiest Postgres, anders bestanden', async () => {
  assert.equal(createStorage({ dataDir: 'x' }).kind, 'bestanden');
  const s = createStorage({ databaseUrl: 'postgres://x@localhost/x' });
  assert.equal(s.kind, 'postgres');
  await s.close();
});
