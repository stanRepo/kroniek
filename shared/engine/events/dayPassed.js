import { DAY_POINTS, LIMITS, addDossier, withLog } from '../state.js';
export const type = 'dayPassed';
export const reduce = (s, { day, phase, omen, news, meters }) => {
  let seq = s.seq;
  const items = news.map((text) => ({ id: 'n' + ++seq, day, text }));
  const players = Object.fromEntries(Object.entries(s.players).map(([id, p]) => {
    const rumors = s.traces.filter((t) => t.by !== id && t.day === s.day).slice(-2).map((t) => ({ text: t.text, source: 'gerucht op straat', sure: false }));
    const next = addDossier({ ...p, points: Math.max(p.points, DAY_POINTS), used: [], hp: Math.min(p.maxHp, p.hp + 3) }, rumors, day);
    return [id, withLog(next, [{ kind: 'dag', text: `Dag ${day}`, data: { phase } }, ...news.map((text) => ({ kind: 'nieuws', text }))])];
  }));
  return { ...s, seq, day, phase, omen, meters, players, news: [...s.news, ...items].slice(-LIMITS.news) };
};
