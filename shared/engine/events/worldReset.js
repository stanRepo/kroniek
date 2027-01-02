import { newWorld } from '../state.js';
export const type = 'worldReset';
export const reduce = (s) => newWorld(s.code);
