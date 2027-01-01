import { log } from '../state.js';
export const type = 'acted';
export const reduce = (s, { turn }) =>
  log({ ...s, turn, suggestions: [] }, { kind: 'actie', by: turn.playerId, text: turn.text });
