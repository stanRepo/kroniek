import { withLog, withPlayer } from '../state.js';
import { TIERS } from '../../rules/tiers.js';
export const type = 'tierAnswered';
export const reduce = (s, { playerId, accept }) => withPlayer(s, playerId, (p) => {
  if (accept) return withLog({ ...p, tier: p.offer, offer: null }, [{ kind: 'gewonnen', text: `Je bent nu ${TIERS[p.offer].name.toLowerCase()}. Terug kan niet meer.` }]);
  const first = p.tier === 0 && !p.achievements.includes('Laat mij maar');
  return withLog({ ...p, offer: null, declinedAt: p.wins, achievements: first ? [...p.achievements, 'Laat mij maar'] : p.achievements },
    [{ kind: 'systeem', text: 'Je blijft wie je bent.' }, ...(first ? [{ kind: 'achievement', text: 'Laat mij maar' }] : [])]);
});
