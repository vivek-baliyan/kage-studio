import test from 'node:test';
import assert from 'node:assert/strict';
import { loudnessJumps, bedUnderVoice, voiced, soundFindings } from '../src/sound.mjs';

const flat = (from, to, m) => Array.from({ length: Math.round((to - from) * 10) }, (_, i) => ({ t: +(from + i / 10).toFixed(1), m }));
test('a 9 LU jump inside 0.5 s with no planned hit is found', () => {
  const j = loudnessJumps([...flat(0, 5, -24), ...flat(5, 8, -14)]);
  assert.equal(j.length, 1); assert.ok(j[0].t >= 4.4 && j[0].t <= 5);
});
test('the same jump on a planned hit is not reported', () => assert.deepEqual(loudnessJumps([...flat(0, 5, -24), ...flat(5, 8, -14)], [5]), []));
test('a rise from silence is not a jump', () => assert.deepEqual(loudnessJumps([...flat(0, 5, -70), ...flat(5, 8, -14)]), []));
test('a gentle 4 LU change is fine', () => assert.deepEqual(loudnessJumps([...flat(0, 5, -20), ...flat(5, 8, -16)]), []));
test('voiced joins words closer than 0.35 s', () => assert.deepEqual(voiced([{ start: 1, end: 1.5 }, { start: 1.7, end: 2 }, { start: 3, end: 3.4 }]), [{ from: 1, to: 2 }, { from: 3, to: 3.4 }]));

// a deterministic "voice" and uncorrelated "music" at 8 kHz
const R = 8000, N = R * 4;
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 - .5;
const voice = Float32Array.from({ length: N }, (_, i) => Math.sin(i * .21) * .3 * (rnd() + .6));
const musicAt = a => Float32Array.from({ length: N + R }, () => rnd() * 2 * a);
const mixWith = a => { const m = musicAt(a); voice.forEach((v, i) => { m[i + R] += v * 1.2; }); return m; };
test('the bed under the voice is measured with the voice taken out', () => {
  const quiet = bedUnderVoice(mixWith(.01), voice, R, 1, [{ from: 1.5, to: 4.5 }]), loud = bedUnderVoice(mixWith(.2), voice, R, 1, [{ from: 1.5, to: 4.5 }]);
  assert.ok(quiet.corr > .8); assert.ok(quiet.bed[0].db < -35, String(quiet.bed[0].db)); assert.ok(loud.bed[0].db > -20 && loud.bed[0].db < -12, String(loud.bed[0].db));
});
test('a loud bed under speech is a ducking warning; a quiet one is not', () => {
  assert.equal(soundFindings({ corr: .9, bed: [{ from: 1, to: 3, db: -15 }], jumps: [] })[0].kind, 'duck');
  assert.deepEqual(soundFindings({ corr: .9, bed: [{ from: 1, to: 3, db: -28 }], jumps: [] }), []);
  assert.deepEqual(soundFindings({ corr: .1, bed: [{ from: 1, to: 3, db: -5 }], jumps: [] }), []);
});
