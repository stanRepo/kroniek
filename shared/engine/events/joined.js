import { log } from '../state.js';
export const type = 'joined';
export const reduce = (s, { player }) =>
  log({ ...s, players: { ...s.players, [player.id]: player } }, { kind: 'systeem', text: `${player.name} schuift aan bij de tafel.` });
