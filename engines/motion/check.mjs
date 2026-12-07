#!/usr/bin/env node
// check.mjs <motion.json>: check a motion plan against the house rules (spec: docs/superpowers/specs/2026-12-07-motion-engine-design.md).
// Reads script.md next to motion.json for the spoken lines. Prints FAIL lines; exit 1 if any.
// node check.mjs (no file): self-test of the eases and of every rule.
import fs from 'node:fs';
import path from 'node:path';
import { EASE, OVERSHOOT } from './eases.mjs';

const HUD = /\b(mark|chapter label|source line|caption)\b/i;
const words = s => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// script.md table rows "| 4 | spoken line | ..." -> {4: "spoken line"}
export function scriptLines(md) {
  const out = {};
  for (const m of md.matchAll(/^\|\s*(\d+)\s*\|([^|]*)\|/gm)) out[m[1]] = m[2].trim();
  return out;
}

export function check(plan, lines) {
  const err = [];
  const shots = plan.shots || [];
  if (!shots.length) return ['no shots'];
  let punches = 0;
  shots.forEach((s, i) => {
    const id = `shot ${s.shot ?? i + 1}`, last = i === shots.length - 1;
    const text = words([].concat(s.line).map(n => lines[n] || '').join(' '));
    if (!text) err.push(`${id}: line ${s.line} not in script.md`);
    if (!s.steps?.length) err.push(`${id}: no steps`);
    for (const st of s.steps || []) {
      if (!st.on || !` ${text} `.includes(` ${words(st.on)} `)) err.push(`${id}: trigger "${st.on}" is not spoken in line ${s.line}`);
      if (st.ease !== 'step' && !EASE[st.ease]) err.push(`${id}: unknown ease "${st.ease}"`);
      if (OVERSHOOT.includes(st.ease) && !s.exception) err.push(`${id}: overshoot ease ${st.ease} needs an exception`);
      if (!(st.frames >= 1 && st.frames <= 60)) err.push(`${id}: frames ${st.frames} outside 1-60`);
      if (HUD.test(st.what || '')) err.push(`${id}: moves the HUD ("${st.what}"); mark, chapter label, source line and caption never move`);
    }
    if (last ? !(s.hold >= 1.0 && s.hold <= 1.4) : !(s.hold >= 1.0)) err.push(`${id}: hold ${s.hold} s ${last ? 'outside 1.0-1.4 (last shot)' : 'under 1.0'}`);
    if (!last && !/^(cut|cover|carry:\S+)$/.test(s.join || '')) err.push(`${id}: join "${s.join}" must be cut, cover or carry:<element> (never a crossfade)`);
    if (s.punch) punches++;
  });
  if (punches > 1) err.push(`${punches} punches; one per Short at most`);
  return err;
}

function selfTest() {
  const assert = (c, m) => { if (!c) { console.error('SELFTEST FAIL: ' + m); process.exit(1); } };
  // measured shapes (% done at t = .1/.25/.5/.75), motionmaxxing references/motion.md section 2
  const shape = { cruise: [10, 25, 50, 75], glide: [16, 39, 69, 91], softInOut: [4, 17, 50, 83], softLand: [30, 59, 85, 95], gentleIn: [1, 6, 24, 55], snapSettle: [54, 84, 96, 98], whip: [23, 52, 83, 97], accelExit: [0, 3, 16, 47], crashOut: [0, 0, 6, 32], popOver: [10, 46, 96, 108], crashIn: [91, 118, 110, 103], bounceHard: [13, 62, 138, 139] };
  for (const [n, f] of Object.entries(EASE)) {
    assert(f(0) === 0 && Math.abs(f(1) - 1) < 1e-9, `${n} endpoints`);
    [0.1, 0.25, 0.5, 0.75].forEach((t, k) => assert(Math.abs(f(t) - shape[n][k] / 100) <= 0.06, `${n} at ${t}: ${f(t).toFixed(3)} vs ${shape[n][k] / 100}`));
  }
  const lines = { 1: 'An AI just found a crack in the encryption.', 2: 'Follow, and I will tell you.' };
  const good = () => ({ shots: [
    { shot: 1, line: 1, steps: [{ on: 'crack', what: 'crack draws', ease: 'softLand', frames: 8 }], hold: 1.2, join: 'cut', punch: true },
    { shot: 2, line: 2, steps: [{ on: 'Follow,', what: 'shuriken stamps', ease: 'snapSettle', frames: 18 }], hold: 1.2 },
  ] });
  assert(check(good(), lines).length === 0, 'good plan passes: ' + check(good(), lines));
  const bad = {
    'word not spoken': p => { p.shots[0].steps[0].on = 'lattice'; },
    'unknown ease': p => { p.shots[0].steps[0].ease = 'power2.out'; },
    'overshoot': p => { p.shots[0].steps[0].ease = 'popOver'; },
    'frames': p => { p.shots[0].steps[0].frames = 90; },
    'short hold': p => { p.shots[0].hold = 0.6; },
    'long end hold': p => { p.shots[1].hold = 2.5; },
    'crossfade': p => { p.shots[0].join = 'crossfade'; },
    'two punches': p => { p.shots[1].punch = true; },
    'HUD moves': p => { p.shots[0].steps[0].what = 'chapter label slides in'; },
    'no steps': p => { p.shots[0].steps = []; },
    'line missing': p => { p.shots[0].line = 7; },
  };
  for (const [name, mut] of Object.entries(bad)) { const p = good(); mut(p); assert(check(p, lines).length > 0, `"${name}" should fail`); }
  const ex = good(); ex.shots[0].steps[0].ease = 'popOver'; ex.shots[0].exception = 'card signature';
  assert(check(ex, lines).length === 0, 'overshoot with exception passes');
  console.log(`selftest ok: 12 eases match the measured shapes, ${Object.keys(bad).length} broken plans fail`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) selfTest();
  else {
    const plan = JSON.parse(fs.readFileSync(file, 'utf8'));
    const lines = scriptLines(fs.readFileSync(path.join(path.dirname(file), 'script.md'), 'utf8'));
    const err = check(plan, lines);
    err.forEach(e => console.log('FAIL ' + e));
    console.log(err.length ? `${err.length} failed` : `ok: ${plan.shots.length} shots`);
    process.exit(err.length ? 1 : 0);
  }
}
