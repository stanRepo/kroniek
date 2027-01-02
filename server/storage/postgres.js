import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { CONFLICT } from './index.js';

/**
 * Bewaart elke wereld als één rij. Zelfde functies als fileStorage.
 * Volgen zetten elkaar snel op, dan wordt alleen de nieuwste toestand geschreven.
 *
 * Tijdens een deploy draaien de oude en de nieuwe server even naast elkaar. Elke rij heeft daarom
 * een kenmerk (rev) dat bij elke schrijfactie verandert. Schreef een ander tussendoor, dan mislukt
 * save() met code CONFLICT en moet de wereld opnieuw geladen worden.
 */
export function postgresStorage(url, { retryMs = 1000, sql = postgres(url, { max: 3, prepare: false, idle_timeout: 20, connect_timeout: 15, onnotice: () => {} }) } = {}) {
  const worlds = new Map(); // code -> { rev, next, run }
  const entry = (code) => { if (!worlds.has(code)) worlds.set(code, { rev: null, next: null, run: null }); return worlds.get(code); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let prepared = null;

  /** Maakt de tabel aan als die er nog niet is. */
  function ready() {
    prepared ??= sql`select to_regclass('werelden') is not null as present`
      .then(([row]) => row.present || sql`create table if not exists werelden (code text primary key, state text not null, rev text not null, updated_at timestamptz not null default now())`)
      .catch((e) => { prepared = null; throw e; });
    return prepared;
  }

  async function write(code, w, state) {
    const text = JSON.stringify(state), rev = randomUUID();
    for (let attempt = 1; ; attempt++) {
      try {
        await ready();
        // Viel de verbinding weg nadat de rij al geschreven was, dan herkent een nieuwe poging zijn eigen rev.
        const rows = await sql`
          insert into werelden (code, state, rev) values (${code}, ${text}, ${rev})
          on conflict (code) do update set state = excluded.state, rev = excluded.rev, updated_at = now()
          where werelden.rev = excluded.rev or werelden.rev = ${w.rev ?? ''}
          returning code`;
        if (!rows.length) throw Object.assign(new Error(`Wereld ${code} is door een andere server gewijzigd.`), { code: CONFLICT });
        w.rev = rev;
        return;
      } catch (e) {
        if (e.code === CONFLICT || attempt === 3) throw e;
        await wait(retryMs * attempt);
      }
    }
  }

  async function drain(code, w) {
    try {
      while (w.next) {
        const state = w.next;
        w.next = null;
        try { await write(code, w, state); } catch (e) {
          // Bij storing blijft de nieuwste toestand klaarstaan voor de volgende save of flush.
          w.next = e.code === CONFLICT ? null : w.next ?? state;
          throw e;
        }
      }
    } finally { w.run = null; }
  }

  return {
    kind: 'postgres',
    ready,
    async load(code) {
      await ready();
      const [row] = await sql`select state, rev from werelden where code = ${code}`;
      entry(code).rev = row?.rev ?? null;
      return row ? JSON.parse(row.state) : null;
    },
    save(code, state) {
      const w = entry(code);
      w.next = state;
      return (w.run ??= drain(code, w));
    },
    async flush() {
      await Promise.allSettled([...worlds.values()].map((w) => w.run));
      const results = await Promise.allSettled([...worlds].filter(([, w]) => w.next).map(([code, w]) => (w.run ??= drain(code, w))));
      for (const r of results) if (r.status === 'rejected') console.error('Opslaan bij afsluiten mislukt', r.reason);
    },
    close: () => sql.end({ timeout: 5 }),
  };
}
