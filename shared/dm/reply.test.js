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
