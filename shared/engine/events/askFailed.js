import { withLog, withPlayer } from '../state.js';
export const type = 'askFailed';
export const reduce = (s, { playerId, reason }) =>
  withPlayer(s, playerId, (p) => withLog({ ...p, points: p.points + (p.pending?.cost ?? 0), pending: null }, [{ kind: 'systeem', text: reason }]));
