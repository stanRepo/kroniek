import test from 'node:test';
import assert from 'node:assert/strict';
import { d20, check } from './dice.js';

test('d20 blijft tussen 1 en 20', () => {
  assert.equal(d20(() => 0), 1);
  assert.equal(d20(() => 0.9999), 20);
});
test('20 slaagt altijd, 1 mislukt altijd', () => {
  assert.equal(check(-5, 30, () => 0.9999).success, true);
  assert.equal(check(50, 2, () => 0).success, false);
});
test('gelijk aan de moeilijkheid is genoeg', () => {
  assert.equal(check(3, 13, () => 0.45).success, true); // worp 10
});
