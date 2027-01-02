import { LIMITS, RuleError, clean } from '../state.js';
import { free } from '../guards.js';
export const type = 'quest';
export const ROUTES = { veilig: 'Veilig', gewaagd: 'Gewaagd', alles: 'Alles of niets' };
/** Vraagt de AI om een compleet questpakket. Kost een punt, uitspelen is gratis. */
export function decide(s, intent, { playerId, now, id }) {
  const p = free(s, playerId, now);
  if (p.quest) throw new RuleError('Je zit al in een quest.');
  if (!Object.hasOwn(ROUTES, intent.route ?? '')) throw new RuleError('Kies hoeveel je waagt.');
  if (p.points < 1) throw new RuleError('Je punten voor vandaag zijn op. Begin een nieuwe dag.');
  const text = clean(intent.wish, LIMITS.answer);
  return [{ type: 'asked', playerId, cost: 1, pending: { id, kind: 'quest', route: intent.route, text, since: now }, entries: text ? [{ kind: 'actie', text }] : [] }];
}
