import { randomUUID } from 'node:crypto';
import { apply, decide } from '../shared/engine/engine.js';
import { playTurn } from '../shared/engine/turn.js';
import { newState, RuleError } from '../shared/engine/state.js';

/** Alle tafels in het geheugen. De server is de enige die de toestand wijzigt. */
export function createTables({ storage, dm, maxTables }) {
  const tables = new Map();

  async function open(code) {
    if (!tables.has(code)) {
      if (tables.size >= maxTables) throw new RuleError('Er zijn te veel tafels open.');
      const loading = make(code);
      tables.set(code, loading);
      loading.catch(() => tables.delete(code));
    }
    return tables.get(code);
  }

  async function make(code) {
    let state = (await storage.load(code)) ?? newState(code);
    if (state.turn) state = { ...state, turn: null }; // beurt overleeft geen herstart
    const listeners = new Set();
    const table = {
      listeners,
      read: () => state,
      transact(fn) {
        const events = fn(state);
        if (events.length) {
          state = apply(state, events);
          for (const l of listeners) l(state);
          storage.save(code, state).catch((e) => console.error('Opslaan mislukt', code, e));
        }
        return state;
      },
      handle(playerId, intent) {
        const id = randomUUID();
        table.transact((s) => {
          const events = decide(s, intent, { playerId, now: Date.now(), id });
          if (events.some((e) => e.type === 'acted') && !dm.takeTurn()) throw new RuleError('De dungeonmaster heeft er voor vandaag genoeg van. Morgen verder.');
          return events;
        });
        if (state.turn?.id === id) return playTurn(table, dm.ask, { onError: (e) => console.error('DM-fout', code, e.message) });
      },
    };
    return table;
  }
  return { open };
}
