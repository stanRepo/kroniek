import { LIMITS, log } from '../state.js';
export const type = 'canonAdded';
export const reduce = (s, { kind, name, text, by }) => {
  const seq = s.seq + 1;
  const next = { ...s, seq, canon: [...s.canon, { id: 'c' + seq, kind, name, text, by }].slice(-LIMITS.canon) };
  return log(next, { kind: 'wereld', text: name, data: { kind, by } });
};
