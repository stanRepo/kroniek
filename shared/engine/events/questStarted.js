import { withLog, withPlayer } from '../state.js';
export const type = 'questStarted';
export const reduce = (s, { playerId, quest }) => withPlayer(s, playerId, (p) => withLog(
  { ...p, pending: null, used: [], quest: { ...quest, at: 0, good: 0 }, place: { ...p.place, ...quest.scenes[0].place } },
  [{ kind: 'titel', text: quest.title }, { kind: 'dm', text: quest.scenes[0].text }]));
