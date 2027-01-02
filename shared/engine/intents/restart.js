import { RuleError } from '../state.js';
import { player } from '../guards.js';
export const type = 'restart';
/** Demo: begin de hele wereld opnieuw. Alleen als je er de enige bent. */
export function decide(s, _intent, { playerId }) {
  player(s, playerId);
  if (Object.keys(s.players).length > 1) throw new RuleError('Je bent hier niet alleen. Deze wereld kan niet opnieuw beginnen.');
  return [{ type: 'worldReset' }];
}
