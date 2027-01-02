import { LIMITS, RuleError, clean } from '../state.js';
import { player } from '../guards.js';
export const type = 'chat';
export function decide(s, intent, { playerId }) {
  const text = clean(intent.text, LIMITS.fact);
  if (!text) throw new RuleError('Schrijf een bericht.');
  return [{ type: 'chatted', by: player(s, playerId).name, text }];
}
