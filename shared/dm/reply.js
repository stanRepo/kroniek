import { LIMITS, PLACES, TIMES, clean } from '../engine/state.js';
import { isTalent } from '../rules/talents.js';
import { METERS, TIES } from '../rules/world.js';
import { available } from '../rules/achievements.js';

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

/** De AI stelt voor, de code beslist: alles wat niet bestaat of te groot is, valt af. */
function outcome(v, allowed, reach) {
  const e = v?.effects && typeof v.effects === 'object' ? v.effects : {};
  const meters = {};
  for (const k of Object.keys(METERS)) { const n = int(e.meters?.[k], -reach, reach); if (n) meters[k] = n; }
  return {
    text: story(v?.text),
    effects: {
      hp: int(e.hp, -4, 2), meters,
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
  return { ...risk(v, ok, bad), talents };
}

export function parseQuest(text, s, id) {
  const v = json(text), l = limits(s, id);
  const scenes = list(v.scenes, 6).map((c) => ({
    text: story(c?.text), place: place(c?.place),
    options: list(c?.options, 4).map((x) => ({ label: clean(x?.label, 90), ...risk(x, outcome(x?.success, ...l), outcome(x?.failure, ...l)) })).filter((x) => x.label && x.success.text),
  }));
  const title = clean(v.title, 60);
  if (!title || scenes.length < 2 || scenes.some((c) => !c.text || c.options.length < 2)) throw unreadable('Onvolledige quest');
  const endings = Object.fromEntries(['clean', 'price', 'lost'].map((k) => [k, outcome(v.endings?.[k], ...l)]));
  if (Object.values(endings).some((e) => !e.text)) throw unreadable('Quest zonder einde');
  return { title, scenes, endings };
}
