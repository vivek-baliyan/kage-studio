import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVES, composePose } from '../src/moves.js';
import { parseFigure } from '../src/styles/tholu/rig.js';
import { makeTholuFigure } from '../src/styles/tholu/puppet.js';
import { CAST } from '../src/styles/tholu/cast.js';
import { renderVideoFrame } from '../src/frame.js';
import { validateVideo } from '../src/validate.js';

const svg = readFileSync(new URL('./fixtures/tholu-inkscape.svg', import.meta.url), 'utf8');
const fig = parseFigure(svg, 'test');
const mkc = (id, layer) => makeTholuFigure({ id, tier: 2, name: id, figure: fig, layer });
const base = mkc('test').base(500);

test('press-in starts hidden-deep', () => {
  const a = { move: 'press-in', t0: 2, dur: 1 };
  assert.equal(composePose(base, [a], 1, 2).depth, 1);
  assert.equal(composePose(base, [a], 3, 2).depth, 0);
  assert.equal(composePose(base, [{ move: 'pull-away', t0: 2, dur: 1 }], 3, 2).depth, 1);
});
test('flip toggles facing once complete', () => {
  const a = { move: 'flip', t0: 2, dur: 1 };
  const mid = composePose(base, [a], 2.5, 2), end = composePose(base, [a], 3, 2);
  assert.ok(mid.flipT > 0 && mid.flipT < 1 && mid.facing === 'right');
  assert.equal(end.facing, 'left'); assert.equal(end.flipT, 0);
});
test('tier 1 cannot flip', () => assert.ok(!MOVES.flip.tiers.includes(1)));
test('validator names moves unavailable in a style', () => {
  const sc = (id, who, move) => ({ id: 's1', type: 'stage', lines: [0], cast: [{ id }], actions: [{ who, move, at: 'start' }], shots: [] });
  const e1 = validateVideo({ scenes: [sc('drummer', 'drummer', 'press-in')] });
  assert.ok(e1.includes("s1: move 'press-in' is not available in the kathputli style"));
  CAST.test = mkc('test');
  try {
    const e2 = validateVideo({ style: 'tholu', scenes: [sc('test', 'test', 'lower-in')] });
    assert.ok(e2.includes("s1: move 'lower-in' is not available in the tholu style"));
    const e3 = validateVideo({ style: 'tholu', scenes: [{ ...sc('test', 'test', 'blink'), set: [{ id: 'typo', x: 1 }] }] });
    assert.ok(e3.some(e => /^s1: unknown scenery 'typo' \(known: .*\btest\b/.test(e)));
  } finally { delete CAST.test; }
});
test('a tholu frame renders', () => {
  CAST.test = mkc('test'); CAST.jest = mkc('jest', 'front');
  const data = { style: 'tholu', lines: [{ i: 0, section: 'story', text: 'क' }], timings: [{ text: 'क', line: 0, start: 2.6, end: 3 }],
    scenes: [{ id: 's1', type: 'stage', lines: [0], cast: [{ id: 'test', mark: 700 }, { id: 'jest', mark: 1500 }], set: [{ id: 'test', x: 300 }],
      actions: [{ who: 'test', move: 'press-in', at: 'start', dur: 1 }], shots: [{ at: 'start', shot: 'wide' }] }] };
  let out; try { out = renderVideoFrame(data, 4); } finally { delete CAST.test; delete CAST.jest; }
  assert.ok(out.includes('data-figure="test"') && out.includes('url(#thot)'));
  assert.ok(!out.includes('clip-path="url(#opening)"') && !out.includes('#bandhani'));
  assert.ok(out.indexOf('data-figure="jest"') > out.lastIndexOf('data-figure="test"'));
});
