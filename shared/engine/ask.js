import { settle } from './settle.js';
import { firstQuest } from './first-quest.js';
import { invasionQuest } from './invasion.js';
import { parseAct, parseOrigin, parseQuest } from '../dm/reply.js';
import { SYSTEM, actPrompt, invasionPrompt, originPrompt, questPrompt } from '../dm/prompt.js';

const KINDS = {
  act: { prompt: actPrompt, events: (text, s, id) => { const r = parseAct(text, s, id); return (t, random) => settle(t, id, r, random, []); } },
  quest: { prompt: questPrompt, events: (text, s, id, strict) => started(id, parseQuest(text, s, id, strict)) },
  invasion: { prompt: invasionPrompt, events: (text, s, id, strict) => started(id, parseQuest(text, s, id, strict)) },
  origin: { prompt: originPrompt, events: (text, s, id, strict) => { const { people, story, quest } = parseOrigin(text, s, id, strict); return () => [{ type: 'originMade', playerId: id, people, story }, { type: 'questStarted', playerId: id, quest }]; } },
};
const started = (playerId, quest) => () => [{ type: 'questStarted', playerId, quest }];

/** Wat er gebeurt als de AI niet antwoordt: een geschreven quest, of het punt terug. */
export function giveUp(s, playerId) {
  const p = s.players[playerId], kind = p?.pending?.kind;
  if (!kind) return [];
  if (kind === 'invasion') return started(playerId, invasionQuest(p.answers))();
  if (kind === 'origin' && s.day === 0) return started(playerId, firstQuest(p.answers))();
  return [{ type: 'askFailed', playerId, reason: kind === 'origin' ? `Je wordt wakker. Het is dag ${s.day}. Kies zelf waar je begint.` : 'Het wordt even stil. Je punt is terug, probeer het opnieuw.' }];
}

/**
 * Laat de AI de openstaande vraag van een speler beantwoorden. Draait op de server én op de testsite.
 * table: {read(), transact(fn)}. askAi: (system, prompt, kind) => Promise<string>
 */
export async function answer(table, playerId, askAi, { random = Math.random, onError = () => {} } = {}) {
  const s = await table.read();
  const pending = s.players[playerId]?.pending;
  if (!pending) return;
  // Alleen wegschrijven als deze vraag nog steeds openstaat.
  const commit = (fn) => table.transact((t) => (t.players[playerId]?.pending?.id === pending.id ? fn(t) : []));
  const { prompt, events } = KINDS[pending.kind];
  for (let attempt = 1; ; attempt++) {
    try {
      const make = events(await askAi(SYSTEM, prompt(s, playerId), pending.kind), s, playerId, attempt === 1);
      await commit((t) => make(t, random));
      return;
    } catch (err) {
      onError(err);
      if (attempt === 1 && err.unreadable) continue;
      await commit((t) => giveUp(t, playerId));
      return;
    }
  }
}
