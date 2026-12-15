// node engines/sound/events.mjs shorts/<channel>/<slug> > out/events.json
// Absolute time of every motion step, timed exactly as the motion runtime plays it:
// a step starts at its word - lead frames and lasts `frames`. Word times from timings.json (voice), else the
// motion engine's estimate (same as a DRAFT render).
import fs from 'node:fs';
import path from 'node:path';
import { scriptLines } from '../motion/check.mjs';
import { shotWords } from '../motion/words.mjs';
const dir = path.resolve(process.argv[2] || ''), FPS = 30;
if (!fs.existsSync(path.join(dir, 'motion.json'))) { console.error('usage: node engines/sound/events.mjs shorts/<channel>/<slug>'); process.exit(1); }
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'motion.json'), 'utf8'));
const timings = path.join(dir, 'timings.json'), draft = !fs.existsSync(timings);
const words = draft
  ? shotWords(plan, scriptLines(fs.readFileSync(path.join(dir, 'script.md'), 'utf8')), fs.readFileSync(path.join(dir, 'shots.md'), 'utf8'), path.join(dir, 'out/stills'))
  : JSON.parse(fs.readFileSync(timings, 'utf8'));
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
let t = 0; const events = [];
if (words.lines) {   // the voice engine's timings.json: absolute word times per script line ({ n, words: [{ w, s }] })
  let cur = 0;
  for (const s of plan.shots) {
    const ws = words.lines.filter(l => [].concat(s.line).includes(l.n)).flatMap(l => l.words), lead = s.lead ?? 2;
    for (const st of s.steps) {
      const x = ws.find(x => norm(x.w) === norm(st.on.split(' ')[0]) && x.s >= cur - 0.6);
      if (!x) { console.error(`shot ${s.shot}: "${st.on}" not in its words`); process.exit(1); }
      cur = x.s; const start = x.s - (st.lead ?? lead) / FPS, len = st.frames / FPS;
      events.push({ shot: s.shot, on: st.on, change: st.change, what: st.what, start: +start.toFixed(3), end: +(start + len).toFixed(3), punch: !!(s.punch && st === s.steps.at(-1)) });
    }
  }
  t = Math.max(...words.lines.map(l => l.e));
} else for (const s of plan.shots) {
  const w = words[s.shot], lead = s.lead ?? 2;
  for (const st of s.steps) {
    const k = w.words.findIndex(x => norm(x.w) === norm(st.on.split(' ')[0]));
    if (k < 0) { console.error(`shot ${s.shot}: "${st.on}" not in its words`); process.exit(1); }
    const start = t + w.words[k].t - lead / FPS, len = st.frames / FPS;
    events.push({ shot: s.shot, on: st.on, change: st.change, what: st.what, start: +start.toFixed(3), end: +(start + len).toFixed(3), punch: !!(s.punch && st === s.steps.at(-1)) });
  }
  t += w.len;
}
console.log(JSON.stringify({ draft, dur: +t.toFixed(3), events }, null, 1));
