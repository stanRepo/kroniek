import { RuleError } from '../state.js';
import { player } from '../guards.js';
export const type = 'tier';
export function decide(s, intent, { playerId }) {
  if (player(s, playerId).offer === null) throw new RuleError('Er ligt geen aanbod.');
  return [{ type: 'tierAnswered', playerId, accept: intent.accept === true }];
}
