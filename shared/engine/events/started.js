import { withLog } from '../state.js';
export const type = 'started';
export const reduce = (s, { player, entries }) => ({ ...s, players: { ...s.players, [player.id]: withLog(player, entries) } });
