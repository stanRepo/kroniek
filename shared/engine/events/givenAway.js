import { LIMITS } from '../state.js';
export const type = 'givenAway';
export const reduce = (s, { playerId }) => {
  const { [playerId]: p, ...players } = s.players;
  if (!p) return s;
  const npc = { name: p.name, tier: p.tier, talents: p.talents, ties: p.ties, achievements: p.achievements, ver: p.answers.ver, knows: p.dossier.slice(-8).map((d) => d.text) };
  return { ...s, players, npcs: [...s.npcs, npc].slice(-LIMITS.npcs) };
};
