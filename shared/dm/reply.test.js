import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAct, parseQuest } from './reply.js';
import { apply, decide } from '../engine/engine.js';
import { newWorld } from '../engine/state.js';

const answers = { naam: 'Mira', leeftijd: '31', thuis: 'bovenwoning', werk: 'verpleegkundige', bellen: 'mijn broer', nooit: 'iemand verraden', ver: 'ver' };
const world = () => { const s = newWorld('t'); return apply(s, decide(s, { type: 'start', answers }, { playerId: 'p', now: 1, id: 'x', random: () => 0.5 })); };

test('vrij idee: altijd drie talentpunten, onzin valt af', () => {
  const r = parseAct('Hier:\n```json\n' + JSON.stringify({ talents: ['liegen', 'laserogen'], talent: 'liegen', dc: 99, success: { text: 'ok', effects: { hp: 50, tie: 'constructor', meters: { grip: -80, maan: 3 }, achievement: 'Koningsmoord', gain: ['a', 'b', 'c'] } }, failure: { text: 'nee' } }) + '\n```', world(), 'p');
  assert.deepEqual(r.talents, ['liegen', 'liegen', 'liegen']);
  assert.equal(r.dc, 18);
  const e = r.success.effects;
  assert.deepEqual([e.hp, e.tie, e.meters, e.achievement, e.gain.length], [2, null, { grip: -2 }, null, 2]);
});
test('zonder uitkomst bij falen is er geen worp', () => {
  assert.equal(parseAct('{"talent":"liegen","dc":12,"success":{"text":"ok"}}', world(), 'p').dc, null);
});
test('achievement uit de eigen trede of fase mag wel', () => {
  assert.equal(parseAct('{"success":{"text":"ok","effects":{"achievement":"Graven"}}}', world(), 'p').success.effects.achievement, 'Graven');
});
test('halve quest wordt geweigerd als onleesbaar', () => {
  for (const t of ['{}', 'niks', '{"title":"x","scenes":[', JSON.stringify({ title: 'x', scenes: [{ text: 'a', options: [] }, null] })]) assert.throws(() => parseQuest(t, world(), 'p'), (e) => e.unreadable);
});

const pack = (scar) => { const o = (e = {}) => ({ text: 'x', effects: e }); return JSON.stringify({ title: 'Q', scenes: Array(4).fill({ good: 'g', bad: 'b', text: 's', options: [{ label: 'a', talent: 'liegen', success: o({ scar }) }, { label: 'b', talent: 'sluipen', success: o() }] }), endings: { clean: o({ scar }), price: o({ scar }), lost: o({ scar }) } }); };
const scar = { text: 'Je telt hardop', weak: 'liegen', strong: 'volhouden' };
const at = (phase, sinceScar) => { const s = world(); return { ...s, phase, players: { p: { ...s.players.p, sinceScar } } }; };
test('breuk zonder litteken wordt eerst geweigerd, daarna toch aangenomen', () => {
  assert.throws(() => parseQuest(pack(null), at(1, 1), 'p', true), (e) => e.unreadable);
  assert.ok(parseQuest(pack(null), at(1, 1), 'p', false));
  const q = parseQuest(pack(scar), at(1, 1), 'p', true);
  assert.deepEqual(q.endings.lost.effects.scar, scar); assert.equal(q.scenes[0].options[0].success.effects.scar, null);
});
test('geen litteken buiten een breuk, en niet met verzonnen talenten', () => {
  assert.equal(parseQuest(pack(scar), at(1, 0), 'p', true).endings.clean.effects.scar, null);
  assert.throws(() => parseQuest(pack({ ...scar, weak: 'vliegen' }), at(2, 1), 'p', true));
});
