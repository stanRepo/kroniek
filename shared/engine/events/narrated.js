import { log } from '../state.js';
export const type = 'narrated';
export const reduce = (s, { text, suggestions }) => log({ ...s, turn: null, suggestions }, { kind: 'dm', text });
