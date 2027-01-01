import { check } from '../rules/dice.js';
import { eventsFromReply } from '../dm/reply.js';

/**
 * Speelt de openstaande beurt uit. Draait op de server én op de testsite.
 * @param {{read:()=>Promise<object>|object, transact:(fn:(s:object)=>object[])=>Promise<object>|object}} table
 * @param {(state:object, roll:object|null)=>Promise<object>} askDm  geeft een ontlede DM-reactie
 */
export async function playTurn(table, askDm, { random = Math.random, onError = () => {} } = {}) {
  let state = await table.read();
  const turn = state.turn;
  if (!turn) return;
  // Alleen wegschrijven als deze beurt nog steeds de lopende is.
  const commit = (fn) => table.transact((s) => (s.turn?.id === turn.id ? fn(s) : []));
  try {
    let reply = await askDm(state, null);
    if (reply.check) {
      const { stat, dc, reason } = reply.check;
      const result = check(state.players[turn.playerId].stats[stat] ?? 0, dc, random);
      state = await commit(() => [{ type: 'rolled', playerId: turn.playerId, stat, reason, result }]);
      if (state.turn?.id !== turn.id) return;
      reply = await askDm(state, { stat, reason, ...result });
    }
    if (!reply.narration) throw new Error('DM-reactie zonder vertelling');
    await commit((s) => eventsFromReply(s, reply));
  } catch (err) {
    onError(err);
    await commit(() => [{ type: 'turnFailed', reason: 'De dungeonmaster verloor even de draad. Probeer je zet opnieuw.' }]);
  }
}
