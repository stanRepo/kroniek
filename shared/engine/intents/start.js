import { LIMITS, QUESTIONS, RuleError, clean, newPlayer } from '../state.js';
export const type = 'start';
/** De antwoorden uit het interview. Ze geven geen talenten, ze worden het verhaal van de speler. */
export function decide(s, intent, { playerId, now, id }) {
  if (s.players[playerId]) throw new RuleError('Je bent al wakker.');
  if (Object.keys(s.players).length >= LIMITS.players) throw new RuleError('Deze wereld is vol.');
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q, clean(intent.answers?.[q], q === 'naam' ? LIMITS.name : LIMITS.answer)]));
  if (QUESTIONS.some((q) => !answers[q])) throw new RuleError('De interviewer wacht nog op een antwoord.');
  const age = Number(answers.leeftijd.match(/\d+/)?.[0]);
  if (!(age >= 18 && age <= 110)) throw new RuleError('Je personage is 18 jaar of ouder.');
  const player = newPlayer(playerId, answers, now);
  const entries = s.day ? [{ kind: 'dag', text: `Dag ${s.day}`, data: { phase: s.phase } }] : [];
  return [{ type: 'started', player, entries }, { type: 'asked', playerId, cost: 0, pending: { id, kind: 'origin', text: '', since: now }, entries: [] }];
}
