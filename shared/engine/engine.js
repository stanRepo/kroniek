import * as events from './events/index.js';
import * as intents from './intents/index.js';
import { RuleError } from './state.js';

/** Past events toe op de toestand. Puur: geen tijd, toeval of netwerk. */
export function apply(state, list) {
  return list.reduce((s, e) => {
    if (!Object.hasOwn(events, e.type)) throw new Error('Onbekend event: ' + e.type);
    return events[e.type].reduce(s, e);
  }, state);
}

/** Vertaalt een verzoek van een speler naar events, of gooit een RuleError. ctx: {playerId, now, id, random} */
export function decide(state, intent, ctx) {
  if (!intent || !Object.hasOwn(intents, intent.type ?? '')) throw new RuleError('Onbekende actie.');
  return intents[intent.type].decide(state, intent, ctx);
}
