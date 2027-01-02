import { LIMITS, RuleError, clean } from '../state.js';
import { player } from '../guards.js';
export const type = 'share';
/** Geeft een feit door. De afzender mag de tekst hebben veranderd; dat ziet de ander niet. */
export function decide(s, intent, { playerId }) {
  const p = player(s, playerId);
  const text = clean(intent.text, LIMITS.fact);
  if (!p.dossier.some((d) => d.id === intent.fact)) throw new RuleError('Dat staat niet in je dossier.');
  if (!text) throw new RuleError('Schrijf wat je vertelt.');
  if (intent.to === playerId || !Object.hasOwn(s.players, intent.to ?? '')) throw new RuleError('Kies aan wie je het vertelt.');
  return [{ type: 'knowledgeShared', to: intent.to, by: p.name, text }];
}
