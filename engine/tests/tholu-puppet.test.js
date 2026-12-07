import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFigure } from '../src/styles/tholu/rig.js';
import { makeTholuFigure, solveArm, handTarget, K_REST } from '../src/styles/tholu/puppet.js';
import { createSwing } from '../src/styles/tholu/swing.js';
import { FIGURES } from '../src/styles/tholu/build-figures.mjs';
import { composePose } from '../src/moves.js';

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
    const c = mk(), p = pose(c, { facing, R: { at: [10, -20], kind: 'open' }, L: { at: [-10, -20], kind: 'open' } });
    const [near, far] = sticks(c.draw(p, 0, {})).map(([x, y]) => [facing === 'left' ? 2 * p.x - x : x, y]);  // raw coords sit inside the mirror group
    const tp = fig.parts.torso.pin, want = (m, at) => { const g = handTarget(fig, m, at); const x = p.x + g[0] - tp[0]; return [facing === 'left' ? 2 * p.x - x : x, p.y + g[1] - tp[1]]; };  // mirrored about pose.x
    const chk = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 2, `${facing}: ${a} vs ${b}`);
    chk(near, want('R', [10, -20]));
    chk(far, want('L', [-10, -20]));
  }
});

test('elbow always bends on the same side of the shoulder-hand travel (sags, never flips)', () => {
  for (const side of ['near', 'far']) {
    const sh = fig.parts[`upper-arm-${side}`].pin;
    for (const [dx, dy] of [[40, 5], [30, -30], [5, -40], [20, 40], [3, 45], [-30, 20]]) {
      const { elbow: e, hand: h } = solveArm(fig, side, [sh[0] + dx, sh[1] + dy]);
      assert.ok((e[0] - sh[0]) * (h[1] - sh[1]) - (e[1] - sh[1]) * (h[0] - sh[0]) <= 1e-9, `${side} ${dx},${dy}: elbow ${e}`);
    }
  }
});

test('forearm swing is gated: held hand stays on target, rest hand swings', () => {
  const run = (R) => {
    const c = mk(3), poseAt = (t) => pose(c, { R, x: 500 + 300 * Math.sin(t * 9) });
    let worst = 0, p;
    for (let t = 0; t <= 1.5 + 1e-9; t += 0.05) {
      p = poseAt(t);
      const [near] = sticks(c.draw(p, t, { poseAt })), g = handTarget(fig, 'R', R.at), tp = fig.parts.torso.pin;
      worst = Math.max(worst, Math.hypot(near[0] - (p.x + g[0] - tp[0]), near[1] - (p.y + g[1] - tp[1])));
    }
    return worst;
  };
  assert.ok(run({ at: [10, -20], kind: 'open' }) < 2, 'held hand drifted');
  assert.ok(run({ at: K_REST.R, kind: 'open' }) > 2, 'rest hand did not swing');
});

test('rest arms hang below the shoulder, nearly straight', () => {
  const c = mk(), p = c.base(500), L = fig.len.upperArm + fig.len.forearm;
  for (const [side, m] of [['near', 'R'], ['far', 'L']]) {
    const { elbow, hand } = solveArm(fig, side, handTarget(fig, m, p[m].at));
    const sh = fig.parts[`upper-arm-${side}`].pin;
    assert.ok(hand[1] - sh[1] > 0.85 * L, `${side} hand not hanging: ${hand} from ${sh}`);
    assert.ok(Math.abs(hand[0] - sh[0]) < 0.35 * L, `${side} hand juts forward: ${hand}`);
    assert.ok(elbow[1] > sh[1] + 0.8 * fig.len.upperArm, `${side} elbow raised: ${elbow}`);
  }
});

test('speaker nods while speaking, deterministically; others never do', () => {
  const head = (out) => +out.match(/data-part="head" transform="[^"]*rotate\(([-\d.e]+)\)/)[1];
  const c = mk(3, { speaker: true }), p = pose(c), on = { speakingAt: () => true }, off = { speakingAt: () => false };
  const vals = [0.1, 0.2, 0.3, 0.4, 0.5].map(t => head(c.draw(p, t, on)));
  assert.ok(Math.max(...vals) > 1 && Math.max(...vals) <= 3.5 + 1e-9 && Math.min(...vals) >= 0, `${vals}`);
  assert.ok(new Set(vals).size > 1, 'head does not move in rhythm');
  assert.equal(head(c.draw(p, 0.3, on)), head(c.draw(p, 0.3, on)));
  for (const t of [0.1, 0.3]) {
    assert.equal(head(c.draw(p, t, off)), 0);
    assert.equal(head(mk(3).draw(pose(mk(3)), t, on)), 0);
  }
});

test('figure art is lamp-lit and scale grows it about the waist', () => {
  const c = mk(3, { scale: 1.25 }), p = pose(c), out = c.draw(p, 0, {});
  assert.ok(out.includes('filter="url(#tglow)"'));
  assert.ok(out.includes(`translate(${p.x},${p.y}) scale(1.25)`));
  assert.ok(c.base(500).y < mk(3).base(500).y, 'scaled figure must stand on the same floor');
});

test('arms are drawn over the legs', () => {
  const out = mk().draw(pose(mk()), 0, {});
  assert.ok(out.indexOf('data-part="upper-arm-near"') > out.indexOf('data-part="thigh-near"'));
});

// Gestures with the real jester rig (frontal torso, shoulders 78 apart, long arms), driven through the shared moves.
const kt = FIGURES.ketigadu, KT = makeTholuFigure({ id: 'kt', tier: 3, name: 'kt', figure: kt });
const hands = (p) => { const [n, f] = sticks(KT.draw(p, 9, {})); return { n, f }; };
const after = (move, args) => composePose(KT.base(500), [{ who: 'kt', move, t0: 0, dur: 1, args: args ?? {} }], 5, 3);

test('namaskar: the two hands meet', () => {
  const { n, f } = hands(after('mudra', { name: 'namaskar' }));
  assert.ok(Math.hypot(n[0] - f[0], n[1] - f[1]) < 10, `gap ${n} ${f}`);
});

test('draw-bow: bow hand and string hand stay spread', () => {
  const { n, f } = hands(after('draw-bow'));
  assert.ok(Math.abs(n[0] - f[0]) >= 60, `spread ${n} ${f}`);
});

test('mudra open and fist return the hand to the hanging rest', () => {
  const r = hands(KT.base(500)).n;
  for (const name of ['open', 'fist']) {
    const p = composePose(KT.base(500), [{ who: 'kt', move: 'mudra', t0: 0, dur: 1, args: { name: 'abhaya' } }, { who: 'kt', move: 'mudra', t0: 2, dur: 1, args: { name } }], 5, 3);
    const { n } = hands(p);
    assert.ok(Math.hypot(n[0] - r[0], n[1] - r[1]) < 2, `${name} ${n} vs rest ${r}`);
  }
});

test('tarjani and abhaya: the upper arm stays clear of the head', () => {
  const sh = kt.parts['upper-arm-near'].pin, tp = kt.parts.torso.pin;
  for (const name of ['tarjani', 'abhaya', 'ashirvad', 'varada']) {
    const p = after('mudra', { name }), { elbow } = solveArm(kt, 'near', handTarget(kt, 'R', p.R.at));
    assert.ok(elbow[1] >= sh[1] - 4, `${name}: elbow ${elbow} above shoulder ${sh}`);
  }
  // shallow reach sags the elbow below the shoulder-hand line
  const { elbow, hand } = solveArm(kt, 'near', [tp[0] + 150, sh[1] - 10]);
  const lineY = sh[1] + (hand[1] - sh[1]) * (elbow[0] - sh[0]) / (hand[0] - sh[0]);
  assert.ok(elbow[1] > lineY, `elbow ${elbow} line ${lineY}`);
});

test('raising either hand from rest to any mudra never jumps the elbow', () => {
  for (const [name, side, m] of ['abhaya', 'ashirvad', 'varada', 'tarjani', 'namaskar', 'dhyana', 'fist'].flatMap(n => [[n, 'near', 'R'], [n, 'far', 'L']])) {
    let prev, worst = 0;
    for (let i = 0; i <= 48; i++) {
      const p = composePose(KT.base(500), [{ who: 'kt', move: 'mudra', t0: 0, dur: 1, args: { name, hand: m } }], i / 48, 3);
      const { elbow } = solveArm(kt, side, handTarget(kt, m, p[m].at));
      if (prev) worst = Math.max(worst, Math.hypot(elbow[0] - prev[0], elbow[1] - prev[1]));
      prev = elbow;
    }
    assert.ok(worst < 15, `${name} ${side}: elbow jumped ${worst.toFixed(1)}`);
  }
});
