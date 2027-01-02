import { claudeDm } from './claude.js';
import { mockDm } from './mock.js';

/** Kiest de verteller en bewaakt het aantal AI-vragen per dag (UTC). */
export function createDm(config) {
  const mode = config.apiKey ? 'claude' : 'mock';
  const ask = config.apiKey ? claudeDm(config) : mockDm();
  let day = '', used = 0;
  return {
    mode, ask,
    takeTurn(now = Date.now()) {
      const today = new Date(now).toISOString().slice(0, 10);
      if (today !== day) { day = today; used = 0; }
      if (used >= config.dailyTurns) return false;
      used++;
      return true;
    },
  };
}
