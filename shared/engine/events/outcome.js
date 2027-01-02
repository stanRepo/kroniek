import { LIMITS, addDossier, addPeople, withLog, withPlayer } from '../state.js';
import { moveMeters } from '../../rules/world.js';
export const type = 'outcome';
/** Verwerkt een al gecontroleerde uitkomst (zie dm/reply.js) in speler en wereld. */
export const reduce = (s, { playerId, entries, effects: e, talents, used }) => {
  const next = withPlayer(s, playerId, (p) => {
    const points = { ...p.talents };
    for (const t of talents) points[t] = (points[t] ?? 0) + 1;
    const earned = e.achievement && !p.achievements.includes(e.achievement);
    const q = {
      ...p, pending: null, talents: points, used: used ? [...p.used, used] : p.used,
      hp: Math.max(0, Math.min(p.maxHp, p.hp + e.hp)),
      items: [...p.items.filter((i) => !e.lose.includes(i)), ...e.gain.filter((i) => !p.items.includes(i))].slice(-LIMITS.items),
      ties: e.tie && !p.ties.includes(e.tie) ? [...p.ties, e.tie] : p.ties,
      place: e.place ? { ...p.place, ...e.place } : p.place,
      achievements: earned ? [...p.achievements, e.achievement] : p.achievements,
    };
    if (e.scar) { q.scars = [...(p.scars ?? []), { ...e.scar, day: s.day }].slice(-LIMITS.scars); q.sinceScar = -1; } // de lopende quest telt zelf niet mee
    return withLog(addPeople(addDossier(q, e.know, s.day), e.people ?? [], s.day), [...entries, ...(e.scar ? [{ kind: 'litteken', text: e.scar.text }] : []), ...(earned ? [{ kind: 'achievement', text: e.achievement }] : [])]);
  });
  return { ...next, meters: moveMeters(s.meters, e.meters), traces: e.trace ? [...s.traces, { by: playerId, day: s.day, text: e.trace }].slice(-LIMITS.traces) : s.traces };
};
