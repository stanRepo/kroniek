import { withPlayer } from '../state.js';
export const type = 'dayReady';
export const reduce = (s, { playerId, now }) => withPlayer(s, playerId, (p) => ({ ...p, readyDay: s.day, seen: now }));
