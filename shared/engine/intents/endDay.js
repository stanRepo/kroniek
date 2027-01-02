import { LIMITS, RuleError } from '../state.js';
import { free } from '../guards.js';
import { nextDay } from '../../rules/world.js';
export const type = 'endDay';
/** Demo: een dag eindigt zodra iedereen die nu speelt klaar is. Niet gekoppeld aan echte tijd. */
export function decide(s, _intent, { playerId, now, id }) {
  const p = free(s, playerId, now);
  if (p.quest) throw new RuleError('Maak eerst je quest af.');
  const waiting = Object.values(s.players).filter((o) => o.id !== playerId && o.readyDay !== s.day && now - o.seen < LIMITS.activeMs);
  const ready = { type: 'dayReady', playerId, now };
  if (waiting.length) return [ready];
  const all = Object.values(s.players);
  const next = { type: 'dayPassed', ...nextDay(s, Math.max(...all.map((o) => o.tier))) };
  // De inval overkomt iedereen die niet midden in iets anders zit.
  const invasion = s.phase === 0 ? all.filter((o) => !o.quest && !o.pending).map((o) => ({ type: 'asked', playerId: o.id, cost: 0, pending: { id: `${id}:${o.id}`, kind: 'invasion', text: '', since: now }, entries: [] })) : [];
  return [ready, next, ...invasion];
}
