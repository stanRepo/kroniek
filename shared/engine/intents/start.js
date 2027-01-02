import { LIMITS, QUESTIONS, RuleError, clean, newPlayer } from '../state.js';
import { firstQuest } from '../first-quest.js';
export const type = 'start';
/** De antwoorden uit het interview. Ze geven geen talenten, ze vullen de wereld van de speler. */
export function decide(s, intent, { playerId, now }) {
  if (s.players[playerId]) throw new RuleError('Je bent al wakker.');
  if (Object.keys(s.players).length >= LIMITS.players) throw new RuleError('Deze wereld is vol.');
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q, clean(intent.answers?.[q], q === 'naam' ? LIMITS.name : LIMITS.answer)]));
  if (QUESTIONS.some((q) => !answers[q])) throw new RuleError('De interviewer wacht nog op een antwoord.');
  const age = Number(answers.leeftijd.match(/\d+/)?.[0]);
  if (!(age >= 18 && age <= 110)) throw new RuleError('Je personage is 18 jaar of ouder.');
  const player = newPlayer(playerId, answers, now);
  if (s.day === 0) return [{ type: 'started', player, entries: [] }, { type: 'questStarted', playerId, quest: firstQuest(answers) }];
  return [{ type: 'started', player, entries: [
    { kind: 'dag', text: `Dag ${s.day}`, data: { phase: s.phase } },
    { kind: 'dm', text: `Je wordt wakker op een plek die je niet meteen herkent. De stem uit je droom is weg. Het is al dag ${s.day}.\n\nVertel eerst wat jij deed op de laatste dag voor de inval.` }] }];
}
