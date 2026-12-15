#!/usr/bin/env node
// check.mjs <motion.json>: check a motion plan against the house rules (spec: docs/superpowers/specs/2026-12-07-motion-engine-design.md).
// Reads script.md (and shots.json, if there) next to motion.json. Prints FAIL lines; exit 1 if any.
// node check.mjs (no file): self-test of the eases and of every rule.
import fs from 'node:fs';
import path from 'node:path';
import { EASE, OVERSHOOT, refEases } from './eases.mjs';
// measured moves copied from references (fit.mjs): ease "ref:<id>"
const REF = refEases(JSON.parse(fs.readFileSync(new URL('./measured.json', import.meta.url), 'utf8')));

const HUD = /\b(chapter label|source line|caption)\b/i;
const words = s => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// script.md table rows "| 4 | spoken line | ..." -> {4: "spoken line"}
export function scriptLines(md) {
  const out = {};
  for (const m of md.matchAll(/^\|\s*(\d+)\s*\|([^|]*)\|/gm)) out[m[1]] = m[2].replace(/\s*\[[^\]]*\]\s*/g, ' ').trim(); // [tags] are voice delivery, not words
  return out;
}

// lines: script.md lines; shotsJson (optional): the shots engine's shots.json. With it, a trigger must be in that
// shot's `words`, and a step's `el` must be an element of the Short (or "view"), never a `locked` layer.
export function check(plan, lines, shotsJson) {
  const err = [];
  const shots = plan.shots || [];
  if (!shots.length) return ['no shots'];
  const src = Object.fromEntries((shotsJson?.shots || []).map(s => [s.id, s]));
  const els = new Set((shotsJson?.shots || []).flatMap(s => (s.elements || []).map(e => e.id)));
  const locked = new Set(shotsJson?.locked || []);
  let punches = 0;
  shots.forEach((s, i) => {
    const id = `shot ${s.shot ?? i + 1}`, last = i === shots.length - 1;
    const from = shotsJson && src[s.shot];
    if (shotsJson && !from) err.push(`${id}: not in shots.json`);
    const text = words(from ? from.words || '' : [].concat(s.line).map(n => lines[n] || '').join(' '));
    if (!text) err.push(`${id}: line ${s.line} not in script.md`);
    if (!s.steps?.length) err.push(`${id}: no steps`);
    for (const st of s.steps || []) {
      if (!st.on || !` ${text} `.includes(` ${words(st.on)} `)) err.push(`${id}: trigger "${st.on}" is not spoken in ${from ? 'its words' : `line ${s.line}`}`);
      if (locked.has(st.el)) err.push(`${id}: moves locked layer "${st.el}"`);
      else if (shotsJson && st.el !== 'view' && !els.has(st.el)) err.push(`${id}: element "${st.el}" not in shots.json`);
      if (st.ease !== 'step' && !EASE[st.ease] && !REF[st.ease]) err.push(`${id}: unknown ease "${st.ease}"${st.ease?.startsWith('ref:') ? ' (not in measured.json)' : ''}`);
      if (st.ease?.startsWith('ref:') && !s.exception) err.push(`${id}: copies a reference (${st.ease}) without exception: "matches <reel> <range>"`);
      if (OVERSHOOT.includes(st.ease) && !s.exception) err.push(`${id}: overshoot ease ${st.ease} needs an exception`);
      if (!(st.frames >= 1 && st.frames <= 60)) err.push(`${id}: frames ${st.frames} outside 1-60`);
      if (HUD.test(st.what || '')) err.push(`${id}: moves the HUD ("${st.what}"); mark, chapter label, source line and caption never move`);
      // element movement: arrive by moving, nothing grows from zero, no fly-ins, fade only as a short helper
      if (st.change === 'arrives' && !st.from) err.push(`${id}: "${st.on}" arrives without \`from\` (elements arrive by moving, not by fading)`);
      if (st.change === 'leaves' && !st.to) err.push(`${id}: "${st.on}" leaves without \`to\``);
      if (st.change === 'moves' && !st.to && !st.from && !st.cls) err.push(`${id}: "${st.on}" moves without \`from\`, \`to\` or \`cls\``);
      if (!st.sel) err.push(`${id}: "${st.on}" has no \`sel\` (the element in the still that changes)`);
      for (const [k, p] of [['from', st.from], ['to', st.to]]) {
        if (!p) continue;
        if (k === 'from' && p.scale !== undefined && p.scale < 0.8) err.push(`${id}: ${k}.scale ${p.scale} under 0.8 (nothing grows from zero)`);
        if (!s.exception && st.change !== 'view moves' && (Math.abs(p.x || 0) > 0.25 || Math.abs(p.y || 0) > 0.25)) err.push(`${id}: ${k} travels over 25 % of the frame (a card signature needs an exception)`);
      }
      if (st.fade !== undefined && !(st.fade >= 2 && st.fade <= 8)) err.push(`${id}: fade ${st.fade} f outside 2-8 (opacity is only a helper)`);
      if (st.children && !s.exception && !(st.children.gaps || []).every(g => g >= 1 && g <= 3)) err.push(`${id}: children gaps must be 1-3 f`);
    }
    if (!s.alive) err.push(`${id}: no \`alive\` (one thing that moves on the hold, or "none: <reason>")`);
    if (s.react && !(s.react.dim >= 0.3 && s.react.dim <= 0.8)) err.push(`${id}: react.dim ${s.react.dim} outside 0.3-0.8`);
    if (s.depth && !(s.depth.bg >= 0.3 && s.depth.bg <= 0.7)) err.push(`${id}: depth.bg ${s.depth.bg} outside 0.3-0.7 of the foreground speed`);
    if (last ? !(s.hold >= 1.0 && s.hold <= 1.4) : !(s.hold >= 1.0)) err.push(`${id}: hold ${s.hold} s ${last ? 'outside 1.0-1.4 (last shot)' : 'under 1.0'}`);
    if (!last && !/^(cut|cover|travel|carry:\S+)$/.test(s.join || '')) err.push(`${id}: join "${s.join}" must be cut, cover, travel or carry:<element> (never a crossfade)`);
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
    { shot: 1, line: 1, steps: [{ on: 'crack', sel: '.crack', what: 'crack draws', change: 'drawn', ease: 'softLand', frames: 8 }], hold: 1.2, join: 'cut', punch: true,
      alive: 'page drifts 1 px/f', react: { dim: 0.55 }, depth: { bg: 0.5 } },
    { shot: 2, line: 2, steps: [{ on: 'Follow,', sel: '.star', what: 'shuriken stamps', change: 'arrives', ease: 'snapSettle', frames: 18, from: { scale: 1.3 }, fade: 5,
      children: { n: 3, gaps: [2, 1, 3] } }], hold: 1.2, alive: 'none: end hold' },
  ] });
  assert(check(good(), lines).length === 0, 'good plan passes: ' + check(good(), lines));
  const bad = {
    'word not spoken': p => { p.shots[0].steps[0].on = 'lattice'; },
    'unknown ease': p => { p.shots[0].steps[0].ease = 'power2.out'; },
    'ref not in ledger': p => { p.shots[0].steps[0].ease = 'ref:no-such-move'; p.shots[0].exception = 'matches x'; },
    'ref without exception': p => { p.shots[0].steps[0].ease = 'ref:' + (Object.keys(REF)[0] || 'x').slice(4); },
    'overshoot': p => { p.shots[0].steps[0].ease = 'popOver'; },
    'frames': p => { p.shots[0].steps[0].frames = 90; },
    'short hold': p => { p.shots[0].hold = 0.6; },
    'long end hold': p => { p.shots[1].hold = 2.5; },
    'crossfade': p => { p.shots[0].join = 'crossfade'; },
    'two punches': p => { p.shots[1].punch = true; },
    'HUD moves': p => { p.shots[0].steps[0].what = 'chapter label slides in'; },
    'no steps': p => { p.shots[0].steps = []; },
    'line missing': p => { p.shots[0].line = 7; },
    'arrives by fade only': p => { delete p.shots[1].steps[0].from; },
    'leaves without to': p => { p.shots[0].steps[0].change = 'leaves'; },
    'moves without from, to or cls': p => { p.shots[0].steps[0].change = 'moves'; },
    'no sel': p => { delete p.shots[0].steps[0].sel; },
    'grows from zero': p => { p.shots[1].steps[0].from = { scale: 0 }; },
    'flies across the frame': p => { p.shots[1].steps[0].from = { x: -0.6 }; },
    'long fade': p => { p.shots[1].steps[0].fade = 15; },
    'children gaps too wide': p => { p.shots[1].steps[0].children.gaps = [6, 6]; },
    'no alive': p => { delete p.shots[0].alive; },
    'react dims to black': p => { p.shots[0].react.dim = 0; },
    'depth too flat': p => { p.shots[0].depth.bg = 1; },
  };
  for (const [name, mut] of Object.entries(bad)) { const p = good(); mut(p); assert(check(p, lines).length > 0, `"${name}" should fail`); }
  const ex = good(); ex.shots[0].steps[0].ease = 'popOver'; ex.shots[0].exception = 'card signature';
  assert(check(ex, lines).length === 0, 'overshoot with exception passes');
  const vm = good(); Object.assign(vm.shots[0].steps[0], { change: 'view moves', from: { x: 0.55 } });
  assert(check(vm, lines).length === 0, 'a view move may travel past 25 %: ' + check(vm, lines));
  // with shots.json: triggers come from the shot's words, steps name element ids, locked layers never move
  const sj = { locked: ['caption', 'source'], shots: [
    { id: 's01', line: 1, words: 'An AI just found a crack', elements: [{ id: 'lock.crack' }] },
    { id: 's02', line: 2, words: 'Follow', elements: [{ id: 'end.mark' }] } ] };
  const withIds = () => { const p = good(); p.shots[0].shot = 's01'; p.shots[1].shot = 's02'; p.shots[0].steps[0].el = 'lock.crack'; p.shots[1].steps[0].el = 'end.mark'; return p; };
  assert(check(withIds(), lines, sj).length === 0, 'shots.json plan passes: ' + check(withIds(), lines, sj));
  const badJ = {
    'locked layer': p => { p.shots[0].steps[0].el = 'caption'; },
    'unknown element': p => { p.shots[0].steps[0].el = 'lock.key'; },
    'word outside shot words': p => { p.shots[0].steps[0].on = 'encryption'; },
    'shot not in shots.json': p => { p.shots[1].shot = 's09'; },
  };
  for (const [name, mut] of Object.entries(badJ)) { const p = withIds(); mut(p); assert(check(p, lines, sj).length > 0, `"${name}" should fail`); }
  console.log(`selftest ok: 12 eases match the measured shapes, ${Object.keys(bad).length + Object.keys(badJ).length} broken plans fail`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) selfTest();
  else {
    const plan = JSON.parse(fs.readFileSync(file, 'utf8'));
    const dir = path.dirname(file), sj = path.join(dir, 'shots.json');
    const lines = scriptLines(fs.readFileSync(path.join(dir, 'script.md'), 'utf8'));
    const err = check(plan, lines, fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj, 'utf8')) : null);
    err.forEach(e => console.log('FAIL ' + e));
    console.log(err.length ? `${err.length} failed` : `ok: ${plan.shots.length} shots`);
    process.exit(err.length ? 1 : 0);
  }
}
