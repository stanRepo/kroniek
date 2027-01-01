import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, decide } from './engine.js';
import { playTurn } from './turn.js';
import { newState, RuleError, LIMITS } from './state.js';

const ctx = (playerId, now = 1000) => ({ playerId, now, id: 't' + now });
function table() {
  let s = newState('t');
  const t = { read: () => s, transact: (fn) => (s = apply(s, fn(s))), do: (i, c) => t.transact((x) => decide(x, i, c)) };
  t.do({ type: 'join', name: 'Mira', archetype: 'sluiper' }, ctx('p1'));
  return t;
}
test('beurt met worp: DM wordt twee keer gevraagd en de beurt sluit', async () => {
  const t = table(); t.do({ type: 'act', text: 'Ik klim' }, ctx('p1'));
  const rolls = [];
  await playTurn(t, async (_s, roll) => { rolls.push(roll); return roll ? { narration: 'Boven!', suggestions: [], effects: [] } : { check: { stat: 'behendigheid', dc: 10, reason: 'glad' } }; }, { random: () => 0.5 });
  assert.equal(rolls[1].total, 14);
  assert.equal(t.read().turn, null);
  assert.deepEqual(t.read().log.slice(-3).map((l) => l.kind), ['actie', 'worp', 'dm']);
});
test('tweede zet wacht op de eerste, een vastgelopen beurt verloopt', () => {
  const t = table(); t.do({ type: 'act', text: 'een' }, ctx('p1', 1000));
  assert.throws(() => t.do({ type: 'act', text: 'twee' }, ctx('p1', 2000)), RuleError);
  t.do({ type: 'act', text: 'drie' }, ctx('p1', 1000 + LIMITS.turnMs));
  assert.equal(t.read().turn.text, 'drie');
});
test('fout van de DM geeft de beurt vrij', async () => {
  const t = table(); t.do({ type: 'act', text: 'x' }, ctx('p1'));
  await playTurn(t, async () => { throw new Error('stuk'); });
  assert.equal(t.read().turn, null);
});
test('laat antwoord op een verlopen beurt verandert niets', async () => {
  const t = table(); t.do({ type: 'act', text: 'oud' }, ctx('p1'));
  await playTurn(t, async () => { t.do({ type: 'act', text: 'nieuw' }, ctx('p1', 999999)); return { narration: 'te laat', suggestions: [], effects: [] }; });
  assert.equal(t.read().turn.text, 'nieuw');
});
test('bijdrage van een speler wordt wereldkennis, dubbele naam niet', () => {
  const t = table(); const c = { type: 'contribute', kind: 'plek', name: 'Zouttoren', text: 'Scheef en leeg.' };
  t.do(c, ctx('p1')); assert.equal(t.read().canon.at(-1).by, 'Mira');
  assert.throws(() => t.do(c, ctx('p1')), RuleError);
});
test('zonder personage geen zet, en vreemde intenties worden geweigerd', () => {
  const t = table();
  assert.throws(() => t.do({ type: 'act', text: 'x' }, ctx('p2')), RuleError);
  assert.throws(() => t.do({ type: 'toString' }, ctx('p1')), RuleError);
});
