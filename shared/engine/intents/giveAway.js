import { player } from '../guards.js';
export const type = 'giveAway';
export function decide(s, _intent, { playerId }) {
  const p = player(s, playerId);
  const effects = { hp: 0, gain: [], lose: [], meters: {}, know: [], achievement: 'Loslaten' };
  const earn = s.phase === 4 && !p.achievements.includes('Loslaten') ? [{ type: 'outcome', playerId, entries: [], talents: [], used: null, effects }] : [];
  return [...earn, { type: 'givenAway', playerId }];
}
