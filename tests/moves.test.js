import test from 'node:test'; import assert from 'node:assert/strict';
import { MOVES, composePose } from '../src/moves.js';
const base = { x:740, y:590, sway:0, tilt:0, expr:'calm', lid:0, R:{at:[70,-20],kind:'open'}, L:{at:[-85,-25],kind:'open'}, prop:{kind:'axe',angle:-80}, halo:0, fire:0, calmGlow:0, shake:0, visible:true, effects:[] };
test('tier-3-only moves', () => { for (const m of ['hop','twirl','turn-back','sit','speak']) assert.deepEqual(MOVES[m].tiers, [3]); });
test('every move is registered with a tier list', () => { for (const [n, m] of Object.entries(MOVES)) assert.ok(m.tiers.length && typeof m.apply === 'function', n); });
test('mudra lands after its duration and not before', () => {
  const acts = [{ who:'p', move:'mudra', args:{ name:'abhaya' }, t0:6, dur:0.7 }];
  assert.equal(composePose(base, acts, 5.9).R.kind, 'open'); assert.equal(composePose(base, acts, 7).R.kind, 'abhaya'); });
test('lower-in starts above the opening', () => assert.ok(composePose(base, [{ move:'lower-in', args:{}, t0:3, dur:2.4 }], 2.9).y < 0));
test('glide-slow never exceeds 120 px/s', () => {
  const a = [{ move:'glide-slow', args:{ to:1240 }, t0:0, dur:1 }];
  assert.ok(composePose(base, a, 1).x - base.x <= 120 + 1e-6); });
test('tier-1 tilt is clamped to 10°', () => assert.equal(composePose(base, [{ move:'tilt', args:{ deg:25 }, t0:0, dur:0.1 }], 1, 1).tilt, 10));
test('close-eyes reaches lid 1 in three steps', () => {
  const a = [{ move:'close-eyes', args:{}, t0:0, dur:0.375 }];
  assert.deepEqual([0.01,0.13,0.26,0.4].map(t => composePose(base, a, t).lid), [1/3, 2/3, 1, 1]); });
test('composePose does not mutate the base pose', () => { const b = structuredClone(base);
  composePose(b, [{ move:'mudra', args:{ name:'abhaya' }, t0:0, dur:0.1 }], 1); assert.deepEqual(b, base); });
