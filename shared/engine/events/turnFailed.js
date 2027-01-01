import { log } from '../state.js';
export const type = 'turnFailed';
export const reduce = (s, { reason }) => log({ ...s, turn: null }, { kind: 'systeem', text: reason });
