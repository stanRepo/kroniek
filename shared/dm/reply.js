import { STATS } from '../rules/archetypes.js';
import { CANON_KINDS, LIMITS, TERRAINS, TIMES, clean } from '../engine/state.js';

const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || 0));
const story = (v) => String(v ?? '').replace(/\r/g, '').trim().slice(0, LIMITS.narration);

/** Haalt het JSON-object uit de tekst van het model en houdt alleen geldige velden over. */
export function parseReply(text) {
  const from = text.indexOf('{'), to = text.lastIndexOf('}');
  if (from < 0 || to < from) throw new Error('Geen JSON in de DM-reactie');
  const raw = JSON.parse(text.slice(from, to + 1));
  if (raw.check && Object.hasOwn(STATS, raw.check.stat)) {
    return { check: { stat: raw.check.stat, dc: clampInt(raw.check.dc, 5, 20), reason: clean(raw.check.reason, 160) } };
  }
  return {
    narration: story(raw.narration),
    suggestions: (Array.isArray(raw.suggestions) ? raw.suggestions : []).map((s) => clean(s, 80)).filter(Boolean).slice(0, 3),
    effects: (Array.isArray(raw.effects) ? raw.effects : []).filter((e) => e && typeof e === 'object').slice(0, 8),
  };
}

/** De AI stelt voor, de code beslist: onbekende spelers, types en te grote waarden vallen af. */
export function eventsFromReply(state, reply) {
  const out = [];
  const find = (n) => Object.values(state.players).find((p) => p.name.toLowerCase() === clean(n, LIMITS.name).toLowerCase());
  const names = new Set(state.canon.map((c) => c.name.toLowerCase()));
  let canon = 0;
  for (const e of reply.effects) {
    const p = find(e.player);
    if (e.type === 'hp' && p) {
      const delta = clampInt(e.delta, -10, 10);
      if (delta) out.push({ type: 'hpChanged', playerId: p.id, delta });
    } else if (e.type === 'item' && p) {
      const add = clean(e.add, 60), remove = clean(e.remove, 60);
      if (add || remove) out.push({ type: 'itemsChanged', playerId: p.id, add: add ? [add] : [], remove: remove ? [remove] : [] });
    } else if (e.type === 'scene') {
      const scene = {};
      if (clean(e.title, 60)) scene.title = clean(e.title, 60);
      if (TERRAINS.includes(e.terrain)) scene.terrain = e.terrain;
      if (TIMES.includes(e.time)) scene.time = e.time;
      if (Object.keys(scene).length) out.push({ type: 'sceneChanged', scene });
    } else if (e.type === 'canon' && Object.hasOwn(CANON_KINDS, e.kind) && canon < 2) {
      const name = clean(e.name, LIMITS.name), text = clean(e.text, LIMITS.canonText);
      if (name && text && !names.has(name.toLowerCase())) {
        names.add(name.toLowerCase()); canon++;
        out.push({ type: 'canonAdded', kind: e.kind, name, text, by: 'Dungeonmaster' });
      }
    }
  }
  return [{ type: 'narrated', text: reply.narration, suggestions: reply.suggestions }, ...out];
}
