export const type = 'itemsChanged';
export const reduce = (s, { playerId, add = [], remove = [] }) => {
  const p = s.players[playerId];
  if (!p) return s;
  const items = [...p.items.filter((i) => !remove.includes(i)), ...add].slice(-20);
  return { ...s, players: { ...s.players, [playerId]: { ...p, items } } };
};
