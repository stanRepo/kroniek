import { randomUUID } from 'node:crypto';
import { apply, decide } from '../shared/engine/engine.js';
import { answer, giveUp } from '../shared/engine/ask.js';
import { newWorld, RuleError } from '../shared/engine/state.js';
import { CONFLICT } from './storage/index.js';

/** Alle werelden in het geheugen. De server is de enige die de toestand wijzigt. */
export function createTables({ storage, dm, maxTables }) {
  const tables = new Map();

  async function open(code) {
    if (!tables.has(code)) {
      if (tables.size >= maxTables) throw new RuleError('Er zijn te veel werelden open.');
      const loading = make(code);
      tables.set(code, loading);
      loading.catch(() => tables.delete(code));
    }
    return tables.get(code);
  }

  async function make(code) {
    let state = (await storage.load(code)) ?? newWorld(code);
    // Een openstaande AI-vraag overleeft geen herstart: punt terug, of de geschreven quest.
    for (const id of Object.keys(state.players)) state = apply(state, giveUp(state, id));
    // Luisteraars krijgen elke nieuwe toestand, of null als deze tafel vervalt en opnieuw geopend moet worden.
    const listeners = new Set(), running = new Set();
    let gone = false;
    const saveFailed = (e) => {
      console.error('Opslaan mislukt', code, e);
      if (e.code !== CONFLICT || gone) return;
      gone = true;
      tables.delete(code);
      for (const l of listeners) l(null);
    };
    const table = {
      listeners,
      read: () => state,
      transact(fn) {
        if (gone) throw new RuleError('De wereld wordt opnieuw geladen.');
        const events = fn(state);
        if (events.length) {
          state = apply(state, events);
          for (const l of listeners) l(state);
          storage.save(code, state).catch(saveFailed);
        }
        return state;
      },
      handle(playerId, intent) {
        const id = randomUUID();
        table.transact((s) => {
          const events = decide(s, intent, { playerId, now: Date.now(), id, random: Math.random });
          if (events.some((e) => e.type === 'asked') && !dm.takeTurn()) throw new RuleError('De verteller zwijgt voor vandaag. Vaste keuzes en contact met anderen werken nog.');
          return events;
        });
        // Eén zet kan voor meer spelers een vraag openen, zoals de inval.
        const open = Object.values(state.players).filter((p) => p.pending && !running.has(p.pending.id));
        return Promise.all(open.map(async (p) => {
          running.add(p.pending.id);
          try { await answer(table, p.id, dm.ask, { onError: (e) => console.error('AI-fout', code, e.message) }); } finally { running.delete(p.pending.id); }
        }));
      },
    };
    return table;
  }
  return { open };
}
