import { log } from '../state.js';
export const type = 'rolled';
export const reduce = (s, { playerId, stat, reason, result }) =>
  log(s, { kind: 'worp', by: playerId, text: reason, data: { stat, ...result } });
