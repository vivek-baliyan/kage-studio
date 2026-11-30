import test from 'node:test'; import assert from 'node:assert/strict';
import { createStringPuppet } from '../src/physics.js';
const ctl = t => ({ x:150, y:320 - 70*Math.max(0, Math.sin(t*3)), aL:[-110,320], aR:[110,320] });
test('deterministic: same t gives same state, forward or after rewind', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); const a = JSON.stringify(p.at(5, ctl)); p.at(9, ctl);
  assert.equal(JSON.stringify(p.at(5, ctl)), a); });
test('incremental: one frame after t=599.96 is fast', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); p.at(599.96, ctl);
  const t0 = performance.now(); p.at(600, ctl); assert.ok(performance.now() - t0 < 5); });
test('puppet never sinks below its floor', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); for (let t = 0; t < 4; t += 1/24) assert.ok(p.at(t, ctl).R.y <= 790 + 1e-9); });
test('hopping bar lifts the puppet off the floor', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); let minY = 790; for (let t = 0; t < 2; t += 1/24) minY = Math.min(minY, p.at(t, ctl).R.y); assert.ok(minY < 760); });
