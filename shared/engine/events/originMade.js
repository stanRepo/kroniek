import { addPeople, withPlayer } from '../state.js';
export const type = 'originMade';
/** De mensen en de rode draad die uit het interview volgen. */
export const reduce = (s, { playerId, people, story }) => withPlayer(s, playerId, (p) => ({ ...addPeople(p, people, s.day), story }));
