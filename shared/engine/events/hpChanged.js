export const type = 'hpChanged';
export const reduce = (s, { playerId, delta }) => {
  const p = s.players[playerId];
  if (!p) return s;
  return { ...s, players: { ...s.players, [playerId]: { ...p, hp: Math.max(0, Math.min(p.maxHp, p.hp + delta)) } } };
};
