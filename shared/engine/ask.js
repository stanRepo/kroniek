import { settle } from './settle.js';
import { parseAct, parseQuest } from '../dm/reply.js';
import { SYSTEM, actPrompt, questPrompt } from '../dm/prompt.js';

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
  const quest = pending.kind === 'quest';
  for (let attempt = 1; ; attempt++) {
    try {
      const text = await askAi(SYSTEM, quest ? questPrompt(s, playerId) : actPrompt(s, playerId), pending.kind);
      const reply = quest ? parseQuest(text, s, playerId, attempt === 1) : parseAct(text, s, playerId);
      await commit((t) => (quest ? [{ type: 'questStarted', playerId, quest: reply }] : settle(t, playerId, reply, random, [])));
      return;
    } catch (err) {
      onError(err);
      if (attempt === 1 && err.unreadable) continue;
      await commit(() => [{ type: 'askFailed', playerId, reason: 'Het wordt even stil. Je punt is terug, probeer het opnieuw.' }]);
      return;
    }
  }
}
