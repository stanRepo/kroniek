import { LIMITS } from '../state.js';
export const type = 'chatted';
export const reduce = (s, { by, text }) => ({ ...s, seq: s.seq + 1, chat: [...s.chat, { id: 'c' + (s.seq + 1), by, text }].slice(-LIMITS.chat) });
