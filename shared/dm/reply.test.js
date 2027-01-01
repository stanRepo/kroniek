import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReply, eventsFromReply } from './reply.js';
import { newState } from '../engine/state.js';
import { apply, decide } from '../engine/engine.js';

const joined = () => {
  const s = newState('t');
  return apply(s, decide(s, { type: 'join', name: 'Mira', archetype: 'sluiper' }, { playerId: 'p1' }));
};
test('leest JSON met tekst eromheen', () => {
  assert.equal(parseReply('Zeker!\n```json\n{"narration":"Hoi"}\n```').narration, 'Hoi');
});
test('onbekende eigenschap levert geen worp op', () => {
  assert.equal(parseReply('{"check":{"stat":"constructor","dc":5}}').check, undefined);
});
test('effecten worden begrensd en onbekende spelers genegeerd', () => {
  const r = parseReply(JSON.stringify({ narration: 'x', effects: [
    { type: 'hp', player: 'mira', delta: -999 }, { type: 'hp', player: 'Niemand', delta: 5 },
    { type: 'scene', terrain: 'ruimteschip' }, { type: 'onzin' }, null] }));
  const ev = eventsFromReply(joined(), r);
  assert.deepEqual(ev.slice(1), [{ type: 'hpChanged', playerId: 'p1', delta: -10 }]);
});
