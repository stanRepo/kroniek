/**
 * De toestand van een wereld. Puur JSON.
 * Wat een speler mag zien, bepaalt view(). Stuur nooit de hele toestand naar een client.
 */
import { METERS } from '../rules/world.js';

export const PLACES = ['straat', 'binnen', 'water', 'bos', 'schuilplaats'];
export const TIMES = ['ochtend', 'dag', 'schemer', 'nacht'];
export const LIMITS = { log: 60, dossier: 40, people: 24, scars: 12, items: 20, news: 12, chat: 40, traces: 20, npcs: 12, players: 8, action: 500, answer: 200, fact: 240, name: 40, story: 1400, pendingMs: 330_000, activeMs: 600_000 };
export const DAY_POINTS = 8;
export const QUESTIONS = ['naam', 'leeftijd', 'thuis', 'werk', 'bellen', 'nooit', 'ver'];

export function newWorld(code) {
  return {
    v: 2, code, seq: 0, day: 0, phase: 0, omen: false,
    meters: { grip: 20, verzet: 15, voorraad: 70, vertrouwen: 60 },
    news: [{ id: 'n0', day: 0, text: 'Troepen aan de grens. De minister noemt het een oefening.' }],
    chat: [], traces: [], npcs: [], players: {},
  };
}

export function newPlayer(id, answers, now) {
  return {
    id, name: answers.naam, answers, hp: 10, maxHp: 10, tier: 0, wins: 0, declinedAt: null, points: DAY_POINTS,
    talents: {}, used: [], items: ['Telefoon', 'Huissleutels'], ties: [], dossier: [], people: [], scars: [], sinceScar: 1, achievements: [],
    story: null, quest: null, pending: null, offer: null, log: [], seq: 0, readyDay: -1, seen: now,
    place: { title: 'Thuis', terrain: 'binnen', time: 'ochtend' },
  };
}

/** Hoe het met iemand gaat. Wie dood is, komt niet terug. */
export const STATUS = ['veilig', 'gewond', 'vermist', 'dood', 'vijand'];
export function addPeople(p, list, day) {
  const people = [...(p.people ?? [])];
  for (const n of list) {
    const i = people.findIndex((x) => x.name.toLowerCase() === n.name.toLowerCase());
    if (i < 0) people.push({ ...n, day });
    else if (people[i].status !== 'dood') people[i] = { ...people[i], ...n, who: n.who || people[i].who, day };
  }
  return { ...p, people: people.slice(-LIMITS.people) };
}

export class RuleError extends Error {}

export function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Voegt logregels toe aan het eigen verhaal van een speler. */
export function withLog(p, entries) {
  let seq = p.seq;
  return { ...p, log: [...p.log, ...entries.map((e) => ({ id: 'l' + ++seq, ...e }))].slice(-LIMITS.log), seq };
}
export const withPlayer = (s, id, fn) => (s.players[id] ? { ...s, players: { ...s.players, [id]: fn(s.players[id]) } } : s);
export function addDossier(p, facts, day) {
  let seq = p.seq;
  const fresh = facts.filter((f) => !p.dossier.some((d) => d.text === f.text)).map((f) => ({ id: 'd' + ++seq, day, ...f }));
  return { ...p, seq, dossier: [...p.dossier, ...fresh].slice(-LIMITS.dossier) };
}

/** Alles wat deze speler mag weten, en niets meer. */
export function view(s, playerId) {
  const p = s.players[playerId];
  const me = p && {
    ...p,
    story: null, // de rode draad is van de verteller
    quest: p.quest && {
      title: p.quest.title, at: p.quest.at, length: p.quest.scenes.length,
      // De uitkomsten van opties blijven op de server.
      options: p.quest.scenes[p.quest.at].options.map(({ label, talent, dc }) => ({ label, talent, dc })),
    },
  };
  return {
    v: s.v, code: s.code, day: s.day, phase: s.phase, news: s.news, chat: p ? s.chat : [], me: me ?? null,
    others: Object.values(s.players).filter((o) => o.id !== playerId).map((o) => ({ id: o.id, name: o.name, ready: o.readyDay === s.day })),
    // Weggegeven: dan pas ziet iedereen wat iemand heeft gedaan.
    gone: s.npcs.map(({ name, tier, achievements, ver }) => ({ name, tier, achievements, ver })),
    meters: p ? Object.fromEntries(Object.entries(METERS).filter(([, m]) => p.ties.includes(m.tie)).map(([k]) => [k, s.meters[k]])) : {},
  };
}
