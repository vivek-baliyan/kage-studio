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

// ---- review v2: pops, cuts, basics, palette, leak ----
import { pops, cutFrameNumbers, parseBlack, parseSilence, parseEbur, basicsFindings, offPalette, paletteFindings, leakFindings } from '../src/review.mjs';

test('a pop is one stray frame in a still picture; motion and cut transitions are not', () => {
  const still = Array(100).fill(0.05);
  const pop = [...still]; pop[49] = 6; pop[50] = 6; // frame 50 differs from 49 and 51
  assert.deepEqual(pops(pop, 24).map(p => p.t), [Math.round((50 / 24) * 100) / 100]);
  const moving = [...still]; for (let i = 40; i < 60; i++) moving[i] = 5;
  assert.deepEqual(pops(moving, 24), [], 'ongoing motion');
  assert.deepEqual(pops(pop, 24, { cuts: [50 / 24] }), [], 'at a scene cut');
});

test('cut sheet: 2 frames either side of each cut, cuts too near the ends dropped', () => {
  assert.deepEqual(cutFrameNumbers([1, 0.02, 9.99], 24, 240), [[22, 23, 24, 25]]);
});

test('ffmpeg log parsers: blackdetect, silencedetect, ebur128 summary', () => {
  assert.deepEqual(parseBlack('[blackdetect @ 0x1] black_start:3.2 black_end:3.5 black_duration:0.3'), [[3.2, 3.5]]);
  const sil = '[silencedetect @ 0x1] silence_start: 10.5\n[silencedetect @ 0x1] silence_end: 12 | silence_duration: 1.5\n[silencedetect @ 0x1] silence_start: 58';
  assert.deepEqual(parseSilence(sil, 60), [[10.5, 12], [58, 60]]);
  const eb = 'Summary:\n\n  Integrated loudness:\n    I:         -14.4 LUFS\n    Threshold: -24.6 LUFS\n\n  Loudness range:\n    LRA:         1.4 LU\n\n  True peak:\n    Peak:       -0.9 dBFS';
  assert.deepEqual(parseEbur(eb), { lufs: -14.4, lra: 1.4, truePeak: -0.9 });
});

test('basics: black and silence mid-video warn, edges do not; true peak over -1 dBTP fails', () => {
  const f = basicsFindings({ black: [[0, 0.1], [5, 5.3]], silence: [[10, 11], [20, 20.5], [59.5, 60]], loud: { truePeak: -0.5 }, duration: 60, short: true });
  assert.deepEqual(f.map(x => `${x.severity}:${x.kind}:${x.t}`), ['warn:black:5', 'warn:silence:10', 'fail:peak:0']);
  assert.deepEqual(basicsFindings({ silence: [[10, 11]], loud: { truePeak: -1.2 }, duration: 60, short: false }), [], 'films allow 2 s; -1.2 is fine');
});

test('palette: mixes, shades past ground and leak antialiasing are on it; a stray blue is not', () => {
  const th = { ground: '#0b1220', ink: '#e8ecf4', leak: '#e8743b' };
  const px = cs => Buffer.from(cs.flat());
  assert.equal(offPalette(px([[11, 18, 32], [232, 236, 244], [120, 127, 138], [0, 0, 0], [5, 9, 16], [232, 116, 59], [120, 67, 45]]), th).share, 0);
  const r = offPalette(px([[11, 18, 32], [30, 100, 255]]), th);
  assert.equal(r.share, 0.5); assert.equal(r.mean, '#1e64ff');
  const f = paletteFindings([{ t: 0, share: 0 }, { t: 1, share: 0.05, mean: '#1e64ff' }, { t: 2, share: 0.08, mean: '#2266ff' }, { t: 3, share: 0 }]);
  assert.equal(f.length, 1); assert.match(f[0].fix, /8\.0 % .* from 1\.0 to 2\.0 s \(mostly #2266ff\)/);
});

test('leak colour off a data-leak element: one warning per element kind', () => {
  const f = leakFindings([{ t: 1, els: ['span.x', 'span.x'] }, { t: 2, els: ['span.x', 'div.y'] }], '#e8743b');
  assert.deepEqual(f.map(x => [x.text, x.t]), [['span.x', 1], ['div.y', 2]]);
  assert.match(f[0].fix, /in 2 sampled frame/);
});
