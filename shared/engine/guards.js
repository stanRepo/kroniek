import { LIMITS, RuleError } from './state.js';
export function player(s, id) {
  const p = s.players[id];
  if (!p) throw new RuleError('Je bent nog niet wakker.');
  return p;
}
/** Deze twee horen bij het verhaal zelf: ze verlopen niet en kosten niets. */
export const STORY_KINDS = ['origin', 'invasion'];

/** De speler, als de AI niet nog met hem bezig is. */
export function free(s, id, now) {
  const p = player(s, id);
  if (p.pending && (STORY_KINDS.includes(p.pending.kind) || now - p.pending.since < LIMITS.pendingMs)) throw new RuleError('De wereld is nog aan zet.');
  return p;
}
