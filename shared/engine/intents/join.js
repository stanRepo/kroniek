import { ARCHETYPES } from '../../rules/archetypes.js';
import { LIMITS, RuleError, clean } from '../state.js';
export const type = 'join';
export function decide(state, intent, { playerId }) {
  if (state.players[playerId]) throw new RuleError('Je zit al aan deze tafel.');
  if (Object.keys(state.players).length >= LIMITS.players) throw new RuleError('Deze tafel is vol.');
  const name = clean(intent.name, LIMITS.name);
  const a = Object.hasOwn(ARCHETYPES, intent.archetype) ? ARCHETYPES[intent.archetype] : null;
  if (!name) throw new RuleError('Geef je personage een naam.');
  if (!a) throw new RuleError('Kies een rol.');
  return [{ type: 'joined', player: { id: playerId, name, archetype: intent.archetype, hp: a.hp, maxHp: a.hp, stats: { ...a.stats }, items: [...a.items] } }];
}
