import { randomUUID } from 'node:crypto';
import { apply, decide } from '../shared/engine/engine.js';
import { answer } from '../shared/engine/ask.js';
import { newWorld, RuleError } from '../shared/engine/state.js';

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
    // Een openstaande AI-vraag overleeft geen herstart: punt terug.
    state = apply(state, Object.values(state.players).filter((p) => p.pending).map((p) => ({ type: 'askFailed', playerId: p.id, reason: 'Het werd even stil. Je punt is terug.' })));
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
          const events = decide(s, intent, { playerId, now: Date.now(), id, random: Math.random });
          if (events.some((e) => e.type === 'asked') && !dm.takeTurn()) throw new RuleError('De verteller zwijgt voor vandaag. Vaste keuzes en contact met anderen werken nog.');
          return events;
        });
        if (state.players[playerId]?.pending?.id === id) return answer(table, playerId, dm.ask, { onError: (e) => console.error('AI-fout', code, e.message) });
      },
    };
    return table;
  }
  return { open };
}
