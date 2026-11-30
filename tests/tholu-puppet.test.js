import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFigure } from '../src/styles/tholu/rig.js';
import { makeTholuFigure, solveArm, toProfile } from '../src/styles/tholu/puppet.js';
import { createSwing } from '../src/styles/tholu/swing.js';

const base = readFileSync(new URL('./fixtures/tholu-inkscape.svg', import.meta.url), 'utf8');
const svg = base.replace('<g id="pins"', '<g id="forearm-near-fist"><path d="M0 0h1v1z"/></g><g id="pins"');
const fig = parseFigure(svg, 'fx');
const mk = (tier = 3, extra = {}) => makeTholuFigure({ id: 'fx', tier, name: 'fx', figure: fig, ...extra });
const pose = (c, o = {}) => ({ ...c.base(500, o.facing), ...o });

test('missing expression head falls back', () => {
  const c = mk(), out = c.draw(pose(c, { expr: 'raudra' }), 0, {});
  assert.ok(out.includes(fig.parts.head.svg));
  assert.ok(out.startsWith('<g data-figure="fx">'));
});

test('missing mudra forearm falls back', () => {
  const c = mk(), out = c.draw(pose(c, { R: { at: [70, -20], kind: 'abhaya' } }), 0, {});
  assert.ok(out.includes(fig.parts['forearm-near'].svg));
  assert.ok(c.draw(pose(c, { R: { at: [70, -20], kind: 'fist' } }), 0, {}).includes(fig.parts['forearm-near-fist'].svg));
});

test('swing is seek-independent', () => {
  const drive = (t) => ({ x: 100 * Math.sin(t * 3), y: 0 });
  const a = createSwing(), b = createSwing();
  b.at(2, drive); b.at(5, drive);
  const x = a.at(5, drive), y = b.at(5, drive);
  for (const k of ['thigh', 'shin', 'fore']) assert.ok(Math.abs(x[k] - y[k]) < 1e-9);
  assert.ok(Math.abs(x.thigh) > 0);
});

test('facing left mirrors', () => {
  const c = mk();
  assert.ok(c.draw(pose(c, { facing: 'left' }), 0, {}).includes('scale(-1,1)'));
  assert.ok(!c.draw(pose(c), 0, {}).includes('scale(-1,1)'));
});

test('tier 1 swing is clamped', () => {
  const c = mk(1), poseAt = (t) => pose(c, { x: 500 + 300 * Math.sin(t * 9) });
  let max = 0;
  for (let t = 0; t < 3; t += 0.05) {
    const m = c.draw(poseAt(t), t, { poseAt }).match(/data-part="thigh-near" transform="[^"]*rotate\(([-\d.e]+)\)/);
    max = Math.max(max, Math.abs(+m[1]));
  }
  assert.ok(max > 0.5 && max <= 4 + 1e-9, `max ${max}`);
});

const sticks = (out) => [...out.matchAll(/<line x1="([-\d.e]+)" y1="([-\d.e]+)"[^>]*stroke-width="4"/g)].map(m => [+m[1], +m[2]]);

test('hand reaches target through the draw path', () => {
  for (const facing of ['right', 'left']) {
    const c = mk(), p = pose(c, { facing, R: { at: [20, 40], kind: 'open' }, L: { at: [-20, 40], kind: 'open' } });
    const [near, far] = sticks(c.draw(p, 0, {})).map(([x, y]) => [facing === 'left' ? 2 * p.x - x : x, y]);  // raw coords sit inside the mirror group
    const want = (at, dx) => { const g = toProfile(at); const x = p.x + g[0] + dx; return [facing === 'left' ? 2 * p.x - x : x, p.y + g[1]]; };  // mirrored about pose.x
    const chk = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 2, `${facing}: ${a} vs ${b}`);
    chk(near, want([20, 40], 0));
    chk(far, want([-20, 40], -24));
  }
});

test('elbow bends forward of the shoulder-hand line', () => {
  const tp = fig.parts.torso.pin;
  for (const side of ['near', 'far']) {
    const sh = fig.parts[`upper-arm-${side}`].pin, g = toProfile([70, 20]);
    const { elbow, hand } = solveArm(fig, side, [tp[0] + g[0], tp[1] + g[1]]);
    const lineX = sh[0] + (hand[0] - sh[0]) * (elbow[1] - sh[1]) / (hand[1] - sh[1]);
    assert.ok(elbow[0] > lineX + 0.1, `${side} elbow ${elbow} line ${lineX}`);
  }
});

test('forearm swing is gated: held hand stays on target, rest hand swings', () => {
  const run = (R) => {
    const c = mk(3), poseAt = (t) => pose(c, { R, x: 500 + 300 * Math.sin(t * 9) });
    let worst = 0, p;
    for (let t = 0; t <= 1.5 + 1e-9; t += 0.05) {
      p = poseAt(t);
      const [near] = sticks(c.draw(p, t, { poseAt })), g = toProfile(R.at);
      worst = Math.max(worst, Math.hypot(near[0] - (p.x + g[0]), near[1] - (p.y + g[1])));
    }
    return worst;
  };
  assert.ok(run({ at: [20, 40], kind: 'open' }) < 2, 'held hand drifted');
  assert.ok(run({ at: [70, -20], kind: 'open' }) > 2, 'rest hand did not swing');
});
