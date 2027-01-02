import { LIMITS, RuleError } from '../state.js';
import { free } from '../guards.js';
import { nextDay } from '../../rules/world.js';
export const type = 'endDay';
/** Demo: een dag eindigt zodra iedereen die nu speelt klaar is. Niet gekoppeld aan echte tijd. */
export function decide(s, _intent, { playerId, now }) {
  const p = free(s, playerId, now);
  if (p.quest) throw new RuleError('Maak eerst je quest af.');
  const waiting = Object.values(s.players).filter((o) => o.id !== playerId && o.readyDay !== s.day && now - o.seen < LIMITS.activeMs);
  const ready = { type: 'dayReady', playerId, now };
  if (waiting.length) return [ready];
  return [ready, { type: 'dayPassed', ...nextDay(s, Math.max(...Object.values(s.players).map((o) => o.tier))) }];
}
