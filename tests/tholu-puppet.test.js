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

test('hand reaches target', () => {
  const tg = toProfile([20, 40]), tp = fig.parts.torso.pin, t = [tp[0] + tg[0], tp[1] + tg[1]];
  const { hand } = solveArm(fig, 'near', t);
  assert.ok(Math.hypot(hand[0] - t[0], hand[1] - t[1]) < 2);
});
