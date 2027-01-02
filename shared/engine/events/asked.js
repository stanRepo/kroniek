import { withLog, withPlayer } from '../state.js';
export const type = 'asked';
export const reduce = (s, { playerId, pending, cost, entries }) =>
  withPlayer(s, playerId, (p) => withLog({ ...p, pending: { ...pending, cost }, points: p.points - cost, seen: pending.since }, entries));
