import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply, decide } from './engine.js';
import { answer, giveUp } from './ask.js';
import { firstQuest } from './first-quest.js';
import { invasionQuest } from './invasion.js';
import { DAY_POINTS, LIMITS, newWorld, RuleError, view } from './state.js';
import { BY_PHASE, BY_TIER } from '../rules/achievements.js';
import { bonusOf, isTalent } from '../rules/talents.js';
import { nextDay } from '../rules/world.js';

const answers = { naam: 'Mira', leeftijd: '31', thuis: 'bovenwoning', werk: 'verpleegkundige', bellen: 'mijn broer', nooit: 'iemand verraden', ver: 'ver' };
function table(names = ['Mira']) {
  let s = newWorld('t'), now = 1000;
  const t = {
    read: () => s, transact: (fn) => (s = apply(s, fn(s))), set: (fn) => (s = fn(s)), later: (ms) => (now += ms),
    do: (id, intent, random = () => 0.9) => { t.transact((x) => decide(x, intent, { playerId: id, now, id: 'i' + Math.random(), random })); if (intent?.type === 'endDay') t.written(); return s; },
    me: (id = 'Mira') => s.players[id],
    written: () => { for (const id of Object.keys(s.players)) if (['origin', 'invasion'].includes(s.players[id].pending?.kind)) t.transact((x) => giveUp(x, id)); },
  };
  for (const naam of names) { t.do(naam, { type: 'start', answers: { ...answers, naam } }); t.written(); }
  return t;
}
const finish = (t, id = 'Mira', random) => { while (t.me(id).quest) t.do(id, { type: 'choose', at: t.me(id).quest.at, option: 0 }, random); };

test('van interview naar volbrachte eerste quest, zonder AI en zonder punten', () => {
  const t = table();
  assert.match(t.me().log[1].text, /mijn broer/);
  finish(t);
  assert.equal(t.me().wins, 1);
  assert.equal(t.me().points, DAY_POINTS);
  assert.ok(t.me().achievements.includes('Goedemorgen'));
  assert.equal(t.me().talents.opletten, 2);
});
test('eerste quest gebruikt alleen bestaande talenten, en falen heeft tekst', () => {
  for (const c of [...firstQuest(answers).scenes, ...invasionQuest(answers).scenes]) for (const o of c.options) { assert.ok(isTalent(o.talent)); assert.ok(o.success.text); if (o.dc) assert.ok(o.failure.text); }
});
test('alles mislukt: geen overwinning', () => { const t = table(); finish(t, 'Mira', () => 0); assert.equal(t.me().wins, 0); assert.equal(t.me().quest, null); });
test('minderjarig personage wordt geweigerd', () => {
  assert.throws(() => decide(newWorld('t'), { type: 'start', answers: { ...answers, leeftijd: '16' } }, { playerId: 'a', now: 1 }), RuleError);
});
test('vrij idee kost een punt en geeft drie talentpunten', async () => {
  const t = table(); finish(t);
  const before = Object.values(t.me().talents).reduce((a, b) => a + b, 0);
  t.do('Mira', { type: 'act', text: 'Ik koop verband' });
  assert.throws(() => t.do('Mira', { type: 'act', text: 'en nog iets' }), RuleError);
  await answer(t, 'Mira', async () => '{"talents":["verzorgen","verzorgen","voorzien"],"success":{"text":"Gelukt."}}');
  assert.equal(t.me().points, DAY_POINTS - 1);
  assert.equal(Object.values(t.me().talents).reduce((a, b) => a + b, 0), before + 3);
  assert.equal(t.me().pending, null);
});
test('AI-fout geeft het punt terug, onleesbaar antwoord krijgt één herkansing', async () => {
  const t = table(); finish(t);
  t.do('Mira', { type: 'quest', route: 'veilig' });
  let n = 0; await answer(t, 'Mira', async () => { n++; return 'geen json'; });
  assert.equal(n, 2); assert.equal(t.me().points, DAY_POINTS); assert.equal(t.me().pending, null);
  t.do('Mira', { type: 'quest', route: 'veilig' });
  n = 0; await answer(t, 'Mira', async () => { n++; throw new Error('stuk'); });
  assert.equal(n, 1); assert.equal(t.me().points, DAY_POINTS);
});
test('laat antwoord op een verlopen vraag verandert niets', async () => {
  const t = table(); finish(t);
  t.do('Mira', { type: 'act', text: 'oud' });
  await answer(t, 'Mira', async () => { t.later(LIMITS.pendingMs); t.do('Mira', { type: 'act', text: 'nieuw' }); return '{"success":{"text":"te laat"}}'; });
  assert.equal(t.me().pending.text, 'nieuw');
});
test('vaardigheid geeft één nieuwe kans', () => {
  const t = table();
  t.set((s) => ({ ...s, players: { Mira: { ...s.players.Mira, talents: { opletten: 3 } } } }));
  const rolls = [0.05, 0.9]; t.do('Mira', { type: 'choose', at: 0, option: 0 }, () => rolls.shift());
  assert.deepEqual(t.me().used, ['opletten']);
  assert.equal(t.me().quest.good, 1);
});
test('dag gaat pas door als alle actieve spelers klaar zijn', () => {
  const t = table(['Mira', 'Bram']); finish(t); finish(t, 'Bram');
  t.do('Mira', { type: 'endDay' }); assert.equal(t.read().day, 0);
  t.do('Bram', { type: 'endDay' }); assert.deepEqual([t.read().day, t.read().phase], [1, 1]);
  assert.equal(t.me('Bram').quest.title, '04:12');
  finish(t); t.later(LIMITS.activeMs); t.do('Mira', { type: 'endDay' }); assert.equal(t.read().day, 2);
});
test('fases volgen elkaar op, steeds met een teken vooraf', () => {
  let w = newWorld('t'); const seen = [0];
  for (let i = 0; i < 14; i++) { const was = w; w = { ...w, ...nextDay(w, 3) }; if (w.phase !== was.phase) { seen.push(w.phase); if (was.phase) assert.ok(was.omen); } }
  assert.deepEqual(seen.slice(0, 5), [0, 1, 2, 3, 4]);
});
test('trede: aanbod, weigeren, en daarna pas weer na twee overwinningen', () => {
  const t = table();
  t.set((s) => ({ ...s, players: { Mira: { ...s.players.Mira, wins: 1 } } }));
  finish(t); assert.equal(t.me().offer, 1);
  t.do('Mira', { type: 'tier', accept: false });
  assert.deepEqual([t.me().tier, t.me().offer, t.me().achievements.includes('Laat mij maar')], [0, null, true]);
  t.set((s) => ({ ...s, players: { Mira: { ...s.players.Mira, offer: 1 } } }));
  t.do('Mira', { type: 'tier', accept: true }); assert.equal(t.me().tier, 1);
});
test('kennis doorgeven: veranderde tekst komt aan zonder dat te verraden', () => {
  const t = table(['Mira', 'Bram']); finish(t);
  const f = t.me().dossier[0];
  t.do('Mira', { type: 'share', fact: f.id, to: 'Bram', text: 'Er is niets aan de hand' });
  const got = t.me('Bram').dossier.at(-1);
  assert.deepEqual([got.text, got.source, got.sure], ['Er is niets aan de hand', 'van Mira gehoord', false]);
  assert.ok(!JSON.stringify(view(t.read(), 'Bram')).includes(f.text));
  assert.throws(() => t.do('Mira', { type: 'share', fact: 'zelfbedacht', to: 'Bram', text: 'x' }), RuleError);
});
test('view verklapt geen uitkomsten, meters of gegevens van anderen', () => {
  const t = table(['Mira', 'Bram']);
  const v = view(t.read(), 'Bram'), text = JSON.stringify(v);
  assert.ok(!text.includes('marechaussee')); assert.ok(!text.includes('"success"')); assert.deepEqual(v.meters, {});
  assert.deepEqual(Object.keys(v.others[0]), ['id', 'name', 'ready']);
  assert.equal(view(t.read(), 'vreemde').me, null);
});
test('weggeven: personage wordt van de wereld en de speler begint opnieuw in dezelfde tijd', () => {
  const t = table(); finish(t); t.do('Mira', { type: 'endDay' });
  t.do('Mira', { type: 'giveAway' });
  assert.equal(t.me(), undefined); assert.equal(view(t.read(), 'Mira').gone[0].name, 'Mira');
  t.do('Mira', { type: 'start', answers: { ...answers, naam: 'Noor' } }); t.written();
  assert.equal(t.me().name, 'Noor'); assert.equal(t.me().quest, null); assert.equal(t.read().day, 1);
});
test('vreemde intenties worden geweigerd', () => {
  const t = table();
  for (const i of [null, {}, { type: 'toString' }, { type: 'choose', at: 0, option: 'length' }, { type: 'tier', accept: true }, { type: 'quest', route: 'constructor' }]) assert.throws(() => t.do('Mira', i), RuleError);
});
test('achievements in de code zijn gelijk aan de documentatie', () => {
  const doc = [...readFileSync(new URL('../../docs/achievements.md', import.meta.url), 'utf8').matchAll(/^\| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], m[2]]).filter(([a]) => a !== 'Achievement');
  assert.deepEqual([...BY_TIER, ...BY_PHASE].flat(), doc);
});

test('de inval laat hoe dan ook een litteken en een verlies achter', () => {
  for (const option of [0, 1, 2]) for (const luck of [0, 0.5, 0.99]) {
    const t = table(); finish(t); t.do('Mira', { type: 'endDay' });
    t.set((s) => ({ ...s, players: { Mira: { ...s.players.Mira, hp: 10 } } }));
    while (t.me().quest) t.do('Mira', { type: 'choose', at: t.me().quest.at, option }, () => luck);
    assert.ok(t.me().people.some((x) => ['dood', 'vermist'].includes(x.status)), `${option} ${luck}`);
    if (t.me().log.at(-1).text.includes('zakt in elkaar')) continue;
    assert.equal(t.me().scars.length, 1); assert.equal(t.me().sinceScar, 0);
  }
});
test('scène opent anders na slagen of falen', () => {
  const open = (luck) => { const t = table(); finish(t); t.do('Mira', { type: 'endDay' }); t.do('Mira', { type: 'choose', at: 0, option: 0 }, () => luck); return t.me().log.at(-1).text; };
  assert.match(open(0.9), /^Je handen trillen/); assert.match(open(0), /^Je hoort haar nog tellen/);
});
test('litteken verandert worpen blijvend', () => {
  const p = { talents: { liegen: 3 }, scars: [{ weak: 'liegen', strong: 'volhouden' }] };
  assert.deepEqual([bonusOf(p, 'liegen'), bonusOf(p, 'volhouden'), bonusOf({ talents: {} }, 'liegen')], [0, 2, 0]);
});
test('wereld van voor de littekens speelt gewoon door', () => {
  const t = table();
  t.set((s) => { const { people, scars, sinceScar, ...old } = s.players.Mira; return { ...s, players: { Mira: old } }; });
  finish(t); t.do('Mira', { type: 'endDay' }); finish(t);
  assert.equal(t.me().scars.length, 1);
});
test('opnieuw beginnen kan alleen als je alleen bent', () => {
  const two = table(['Mira', 'Bram']); assert.throws(() => two.do('Mira', { type: 'restart' }), RuleError);
  const t = table(); t.do('Mira', { type: 'restart' }); assert.deepEqual(t.read(), newWorld('t'));
});

const packed = (title, n = 4) => { const o = (e = {}) => ({ text: 'x', effects: e }), scar = { text: 'l', weak: 'liegen', strong: 'sluipen' }; return { title, scenes: Array(n).fill({ text: 's', options: [{ label: 'a', talent: 'liegen', success: o() }, { label: 'b', talent: 'sluipen', success: o() }] }), endings: { clean: o({ scar }), price: o({ scar }), lost: o({ scar }) } }; };
const origin = (line) => JSON.stringify({ people: ['Daan', 'Els', 'Karim'].map((name) => ({ name, who: 'iemand' })), story: { line, test: 'proef' }, quest: packed('Eigen begin', 3) });
test('interview wordt een eigen verhaal: mensen, geheime draad en eerste quest, zonder punten', async () => {
  const t = table([]);
  t.do('Mira', { type: 'start', answers });
  assert.throws(() => t.do('Mira', { type: 'act', text: 'x' }), RuleError);
  let seen; await answer(t, 'Mira', async (_s, prompt) => { seen = prompt; return origin('een verpleegkundige en haar broer'); });
  for (const a of ['bovenwoning', 'verpleegkundige', 'mijn broer', 'iemand verraden']) assert.ok(seen.includes(a), a);
  assert.deepEqual([t.me().quest.title, t.me().people.length, t.me().points], ['Eigen begin', 3, DAY_POINTS]);
  assert.ok(!JSON.stringify(view(t.read(), 'Mira')).includes('een verpleegkundige en haar broer'));
});
test('inval wordt voor elke speler apart gevraagd en gebruikt zijn eigen antwoorden', async () => {
  const t = table([]);
  for (const [id, werk] of [['a', 'bakker'], ['b', 'piloot']]) { t.do(id, { type: 'start', answers: { ...answers, naam: id, werk } }); await answer(t, id, async () => origin(werk)); finish(t, id); }
  const act = (id) => t.transact((x) => decide(x, { type: 'endDay' }, { playerId: id, now: 5000, id: 'dag' }));
  act('a'); act('b');
  const ids = ['a', 'b'].map((id) => t.me(id).pending.id); assert.notEqual(ids[0], ids[1]);
  const prompts = {}; for (const id of ['a', 'b']) await answer(t, id, async (_s, p) => { prompts[id] = p; return JSON.stringify(packed('Inval van ' + id)); });
  assert.ok(prompts.a.includes('bakker') && !prompts.a.includes('piloot')); assert.ok(prompts.b.includes('piloot'));
  assert.equal(t.me('b').quest.title, 'Inval van b');
});
test('zonder antwoord van de AI starten de geschreven quests', async () => {
  const t = table([]); t.do('Mira', { type: 'start', answers });
  await answer(t, 'Mira', async () => { throw new Error('stuk'); });
  assert.equal(t.me().quest.title, 'Niet over de telefoon');
});
