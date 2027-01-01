import { CANON_KINDS, LIMITS, RuleError, clean } from '../state.js';
export const type = 'contribute';
export function decide(state, intent, { playerId }) {
  const player = state.players[playerId];
  if (!player) throw new RuleError('Maak eerst een personage.');
  const name = clean(intent.name, LIMITS.name);
  const text = clean(intent.text, LIMITS.canonText);
  if (!Object.hasOwn(CANON_KINDS, intent.kind)) throw new RuleError('Kies wat je toevoegt.');
  if (!name || !text) throw new RuleError('Vul een naam en een beschrijving in.');
  if (state.canon.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new RuleError('Die naam bestaat al in deze wereld.');
  return [{ type: 'canonAdded', kind: intent.kind, name, text, by: player.name }];
}
