import test from 'node:test';
import assert from 'node:assert/strict';
import { energyWarnings, densityWarnings } from '../src/rhythm.js';

const sc = (id, energy, type = 'poster') => ({ id, energy, type });
test('no energy set: nothing to say', () => assert.deepEqual(energyWarnings([sc('a', undefined, 'x'), sc('b', undefined, 'y'), sc('c', undefined, 'x')]), []));
test('partial energy is a warning', () => assert.match(energyWarnings([sc('a', 3), sc('b'), sc('c', 5)])[0], /2 of 3/));
test('a flat curve is a warning', () => assert.ok(energyWarnings([sc('a', 5, 'x'), sc('b', 5, 'y'), sc('c', 6, 'x')]).some(w => /flat/.test(w))));
test('a peak right after an equal or higher scene is a warning', () => {
  const w = energyWarnings([sc('a', 2, 'x'), sc('b', 8, 'y'), sc('c', 9, 'x'), sc('d', 1, 'y')]);
  assert.ok(w.some(x => /c is the highest/.test(x)));
});
test('a curve with a dip before the peak is fine', () => assert.deepEqual(energyWarnings([sc('a', 6, 'x'), sc('b', 2, 'y'), sc('c', 9, 'x'), sc('d', 3, 'y')]), []));
test('the opening scene may be the peak', () => assert.deepEqual(energyWarnings([sc('a', 9, 'x'), sc('b', 3, 'y'), sc('c', 6, 'x')]), []));
test('three scenes of one type in a row is a warning', () => assert.ok(energyWarnings([sc('a', 1, 'k'), sc('b', 5, 'k'), sc('c', 9, 'k')]).some(w => /all 'k'/.test(w))));
test('a gap over 3 s between events is a warning', () => {
  const w = densityWarnings([1, 2, 6.5, 7], 9);
  assert.equal(w.length, 1); assert.match(w[0], /from 2\.0 s to 6\.5 s/);
});
test('events closer than 3 s apart are fine, including the ends', () => assert.deepEqual(densityWarnings([2.5, 5, 7.5], 10), []));
