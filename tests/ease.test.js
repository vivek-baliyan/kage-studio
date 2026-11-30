import test from 'node:test'; import assert from 'node:assert/strict';
import { win, bump, back, ik, step8 } from '../src/kit/ease.js';
test('win clamps', () => { assert.equal(win(0,1,2),0); assert.equal(win(3,1,2),1); assert.equal(win(1.5,1,2),0.5); });
test('bump peaks mid-window', () => { assert.equal(bump(1.5,1,2),1); assert.equal(bump(2,1,2) < 1e-9, true); });
test('back overshoots then lands on 1', () => { assert.ok(Math.max(...[.6,.7,.8,.9].map(back)) > 1); assert.equal(back(1),1); });
test('ik reaches a reachable target, elbow outward', () => {
  const { e, h } = ik([0,0],[100,0],1); assert.ok(Math.hypot(h[0]-100,h[1]) < 1e-6);
  assert.ok(Math.abs(Math.hypot(e[0],e[1]) - 72) < 1e-6); });
test('ik clamps an unreachable target to arm length', () => { const { h } = ik([0,0],[1000,0],-1); assert.ok(Math.abs(Math.hypot(...h) - 137) < 1e-6); });
test('step8 quantises to 1/8 s', () => assert.equal(step8(1.37), 1.25));
