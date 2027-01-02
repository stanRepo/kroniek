import { LIMITS, PLACES, STATUS, TIMES, clean } from '../engine/state.js';
import { isTalent } from '../rules/talents.js';
import { METERS, TIES } from '../rules/world.js';
import { available } from '../rules/achievements.js';
import { beatFor } from '../rules/tension.js';

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || 0));
const list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
const story = (v) => String(v ?? '').replace(/\r/g, '').trim().slice(0, LIMITS.story);
const unreadable = (m) => Object.assign(new Error(m), { unreadable: true });

function json(text) {
  const from = text.indexOf('{'), to = text.lastIndexOf('}');
  if (from < 0 || to < from) throw unreadable('Geen JSON in het antwoord');
  try { return JSON.parse(text.slice(from, to + 1)); } catch (e) { throw unreadable('Ongeldige JSON: ' + e.message); }
}

function place(v) {
  if (!v || typeof v !== 'object') return null;
  const out = {};
  if (clean(v.title, 40)) out.title = clean(v.title, 40);
  if (PLACES.includes(v.terrain)) out.terrain = v.terrain;
  if (TIMES.includes(v.time)) out.time = v.time;
  return Object.keys(out).length ? out : null;
}

const people = (v, n) => list(v, n).map((x) => ({ name: clean(x?.name, 60), who: clean(x?.who, 160), status: STATUS.includes(x?.status) ? x.status : 'veilig' })).filter((x) => x.name);

function scar(v) {
  const text = clean(v?.text, 120);
  return text && isTalent(v.weak) && isTalent(v.strong) && v.weak !== v.strong ? { text, weak: v.weak, strong: v.strong } : null;
}

/** De AI stelt voor, de code beslist: alles wat niet bestaat of te groot is, valt af. */
function outcome(v, allowed, reach) {
  const e = v?.effects && typeof v.effects === 'object' ? v.effects : {};
  const meters = {};
  for (const k of Object.keys(METERS)) { const n = int(e.meters?.[k], -reach, reach); if (n) meters[k] = n; }
  return {
    text: story(v?.text),
    effects: {
      hp: int(e.hp, -5, 2), meters,
      people: people(e.people, 2),
      scar: scar(e.scar),
      gain: list(e.gain, 2).map((i) => clean(i, 60)).filter(Boolean),
      lose: list(e.lose, 2).map((i) => clean(i, 60)).filter(Boolean),
      know: list(e.know, 2).map((k) => ({ text: clean(k?.text, LIMITS.fact), source: clean(k?.source, 60) || 'onbekend', sure: k?.sure === true })).filter((k) => k.text),
      tie: typeof e.tie === 'string' && Object.hasOwn(TIES, e.tie) ? e.tie : null,
      trace: clean(e.trace, LIMITS.fact), place: null,
      achievement: allowed.has(e.achievement) ? e.achievement : null,
    },
  };
}
/** Wat deze speler kan behalen, en hoe hard hij de wereld kan raken: groter per trede. */
const limits = (s, id) => { const p = s.players[id]; return [new Set(available(p.tier, s.phase, p.achievements).map(([n]) => n)), 2 + p.tier * 2]; };

function risk(v, success, failure) {
  const talent = isTalent(v?.talent) ? v.talent : null;
  // Zonder tekst voor falen kan er ook niet gefaald worden.
  const dc = talent && failure.text && Number(v.dc) ? int(v.dc, 6, 18) : null;
  return { talent, dc, success, failure };
}

export function parseAct(text, s, id) {
  const v = json(text), l = limits(s, id);
  const ok = outcome(v.success, ...l), bad = outcome(v.failure, ...l);
  if (!ok.text) throw unreadable('Uitkomst zonder tekst');
  ok.effects.place = place(v.place); bad.effects.place = place(v.place);
  // Elke prompt is evenveel waard: altijd precies drie talentpunten.
  const talents = list(v.talents, 3).filter(isTalent);
  if (!talents.length) talents.push(isTalent(v.talent) ? v.talent : 'volhouden');
  while (talents.length < 3) talents.push(talents[0]);
  ok.effects.scar = bad.effects.scar = null;
  return { ...risk(v, ok, bad), talents };
}

/** strict: eis wat de spanning nu vraagt. Alleen bij de eerste poging, anders krijgt de speler niets. */
export const parseQuest = (text, s, id, strict = false) => quest(json(text), s, id, strict);

/** De start van een speler: mensen en rode draad uit het interview, plus zijn eerste quest. */
export function parseOrigin(text, s, id, strict = false) {
  const v = json(text);
  const cast = people(v.people, 5), story = { line: clean(v.story?.line, 240), test: clean(v.story?.test, 300) };
  if (strict && (cast.length < 3 || !story.line || !story.test)) throw unreadable('Start zonder mensen of rode draad');
  return { people: cast, story, quest: quest(v.quest ?? {}, s, id, strict) };
}

function quest(v, s, id, strict) {
  const l = limits(s, id);
  const scenes = list(v.scenes, 6).map((c) => ({
    text: story(c?.text), good: story(c?.good), bad: story(c?.bad), place: place(c?.place),
    options: list(c?.options, 4).map((x) => ({ label: clean(x?.label, 90), ...risk(x, outcome(x?.success, ...l), outcome(x?.failure, ...l)) })).filter((x) => x.label && x.success.text),
  }));
  const title = clean(v.title, 60);
  if (!title || scenes.length < 2 || scenes.some((c) => !c.text || c.options.length < 2)) throw unreadable('Onvolledige quest');
  const endings = Object.fromEntries(['clean', 'price', 'lost'].map((k) => [k, outcome(v.endings?.[k], ...l)]));
  if (Object.values(endings).some((e) => !e.text)) throw unreadable('Quest zonder einde');
  const beat = beatFor(s.players[id], s.phase);
  if (strict && beat.scar && Object.values(endings).some((e) => !e.effects.scar)) throw unreadable('Breuk zonder litteken');
  // Een litteken hoort bij een breuk. Anders slijt het.
  const all = [...Object.values(endings), ...scenes.flatMap((c) => c.options.flatMap((x) => [x.success, x.failure]))];
  for (const e of all) if (!beat.scar || !Object.values(endings).includes(e)) e.effects.scar = null;
  return { title, scenes, endings };
}
