import { RuleError } from '../state.js';
import { free } from '../guards.js';
import { settle } from '../settle.js';
export const type = 'choose';
/** Een vaste keuze in een scène. Gratis: de uitkomst lag al vast in het questpakket. */
export function decide(s, intent, { playerId, now, random }) {
  const p = free(s, playerId, now);
  const option = Number.isInteger(intent.option) ? p.quest?.scenes[p.quest.at].options[intent.option] : null;
  if (!option || p.quest.at !== intent.at) throw new RuleError('Die keuze is er niet meer.');
  return settle(s, playerId, { ...option, talents: option.talent ? [option.talent, option.talent] : [] }, random, [{ kind: 'actie', text: option.label }]);
}
