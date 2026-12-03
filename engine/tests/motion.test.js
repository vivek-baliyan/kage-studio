import test from 'node:test'; import assert from 'node:assert/strict';
import { easeOut, easeIn, easeInOut, sine, settle, stagger, profile } from '../src/kit/motion.js';

test('easings run 0 -> 1 and clamp', () => {
  for (const e of [easeOut, easeIn, easeInOut, sine, settle]) { assert.equal(e(0), 0); assert.equal(e(1), 1); assert.equal(e(2), 1); assert.equal(e(-1), 0); }
});
test('arrivals decelerate, exits accelerate', () => { assert.ok(easeOut(0.2) > 0.2); assert.ok(easeIn(0.2) < 0.2); });
test('settle overshoots by about the amount asked, rigid does not', () => {
  const peak = o => Math.max(...Array.from({ length: 200 }, (_, i) => settle(i / 199, o)));
  assert.ok(Math.abs(peak(0.04) - 1.04) < 0.01, `peak ${peak(0.04)}`);
  assert.equal(peak(0), 1);
});
test('a stagger of any size finishes within 0.5 s', () => {
  for (const n of [2, 5, 12]) assert.ok(stagger(0.501, 0, n - 1, n, 0.3) === 1);
  assert.ok(stagger(0.1, 0, 1, 3, 0.3) < stagger(0.1, 0, 0, 3, 0.3));
});
test('every channel has a profile; unknown channels fall back', () => {
  assert.equal(profile('katha-shankh').ease, 'sine');
  assert.equal(profile('nope').ease, 'easeOut');
});
