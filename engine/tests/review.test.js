import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motionReport, parseDiffs, LIMITS } from '../src/review.mjs';

const fps = 24, sec = (n, v) => Array(Math.round(n * fps)).fill(v);

test('a clean short: moves at once, keeps moving, holds 1.5 s at the end', () => {
  const r = motionReport([...sec(5, 3), ...sec(1.5, 0)], fps);
  assert.equal(r.firstMove, 0);
  assert.deepEqual(r.deadAir, []);
  assert.equal(r.endHold, 1.5);
  assert.deepEqual(r.problems, []);
});

test('a slow opening is flagged', () => {
  const r = motionReport([...sec(1, 0), ...sec(4, 2), ...sec(1.2, 0)], fps);
  assert.equal(r.firstMove, 1);
  assert.match(r.problems[0], /opening: nothing moves for the first 1\.0 s/);
});

test('dead air in the middle is flagged, short pauses are not', () => {
  const r = motionReport([...sec(2, 2), ...sec(2, 0), ...sec(2, 2), ...sec(1, 0), ...sec(2, 2), ...sec(1, 0)], fps);
  assert.deepEqual(r.deadAir, [[2, 4]]);
  assert.equal(r.problems.length, 1);
  assert.match(r.problems[0], /dead air: nothing changes from 2\.0 to 4\.0 s/);
});

test('slow drift counts as motion, sub-threshold noise does not', () => {
  assert.deepEqual(motionReport([...sec(4, 0.3), ...sec(1, 0)], fps).problems, []);
  assert.match(motionReport([...sec(1, 2), ...sec(3, 0.04), ...sec(1, 2), ...sec(1, 0)], fps).problems[0], /dead air/);
});

test('no end hold, and a flicker inside the hold, are flagged', () => {
  assert.match(motionReport(sec(5, 2), fps).problems[0], /end hold: the last frame holds 0\.0 s/);
  const r = motionReport([...sec(4, 2), ...sec(1, 0), 5, 5, 0, 0, 0, 8, 0, 0, 7, 7, 0], fps);
  assert.match(r.problems[0], /flickers/);
});

test('films: longer limits, no end-hold rule', () => {
  const r = motionReport([...sec(2, 0), ...sec(10, 1), ...sec(3.5, 0), ...sec(10, 1)], fps, LIMITS.film);
  assert.deepEqual(r.problems, []);
});

test('a video that never moves', () => {
  assert.deepEqual(motionReport(sec(3, 0), fps).problems, ['nothing moves at all']);
});

test('a hold one frame short of the limit passes (frame rounding)', () => {
  assert.deepEqual(motionReport([...sec(4, 2), ...Array(23).fill(0)], fps).problems, []);
});

test('a final pop after a pause is not flicker', () => {
  const r = motionReport([...sec(3, 2), ...sec(1, 0), ...sec(0.5, 3)], fps);
  assert.doesNotMatch(r.problems[0], /flickers/);
});

test('parseDiffs reads exponent values as tiny numbers, not their digits', () => {
  const out = 'lavfi.signalstats.YAVG=0.463611\nlavfi.signalstats.YAVG=3.85802e-05\nlavfi.signalstats.YAVG=0\n';
  assert.deepEqual(parseDiffs(out), [0.463611, 3.85802e-05, 0]);
});
