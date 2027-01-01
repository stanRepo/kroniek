import { LIMITS, RuleError, clean } from '../state.js';
export const type = 'act';
export function decide(state, intent, { playerId, now, id }) {
  if (!state.players[playerId]) throw new RuleError('Maak eerst een personage.');
  const text = clean(intent.text, LIMITS.action);
  if (!text) throw new RuleError('Schrijf wat je doet.');
  if (state.turn && now - state.turn.since < LIMITS.turnMs) throw new RuleError('De dungeonmaster is nog bezig met de vorige zet.');
  return [{ type: 'acted', turn: { id, playerId, text, since: now } }];
}
