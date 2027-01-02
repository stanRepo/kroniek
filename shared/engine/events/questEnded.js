import { withLog, withPlayer } from '../state.js';
import { offerFor } from '../../rules/tiers.js';
export const type = 'questEnded';
export const reduce = (s, { playerId, won, text }) => withPlayer(s, playerId, (p) => {
  const q = { ...p, quest: null, sinceScar: (p.sinceScar ?? 1) + 1, wins: p.wins + (won ? 1 : 0), hp: Math.max(p.hp, 3) };
  return withLog({ ...q, offer: won ? offerFor(q, s.phase) : p.offer }, [{ kind: won ? 'gewonnen' : 'systeem', text }]);
});
