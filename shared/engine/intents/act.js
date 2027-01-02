import { LIMITS, RuleError, clean } from '../state.js';
import { free } from '../guards.js';
export const type = 'act';
/** Een vrij getypt idee, binnen of buiten een quest. Kost een punt. */
export function decide(s, intent, { playerId, now, id }) {
  const p = free(s, playerId, now);
  const text = clean(intent.text, LIMITS.action);
  if (!text) throw new RuleError('Schrijf wat je doet.');
  if (p.points < 1) throw new RuleError('Je punten voor vandaag zijn op. Vaste keuzes en contact met anderen blijven gratis.');
  return [{ type: 'asked', playerId, cost: 1, pending: { id, kind: 'act', text, since: now }, entries: [{ kind: 'actie', text }] }];
}
