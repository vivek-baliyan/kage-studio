// fit.mjs: turn a measured track (measure.py) into a motion step, and keep the ledger of measured moves.
//   node fit.mjs <track.json>                                     the move and how each of the 12 eases fits it
//   node fit.mjs <track.json> --add <id> --reel <reel> --what <text>   also append it to measured.json
//   node fit.mjs --report                                         new eases to propose, unused eases to flag
//   node fit.mjs                                                  self-test
import fs from 'node:fs';
import { EASE } from './eases.mjs';

const LEDGER = new URL('./measured.json', import.meta.url);
export const GOOD = 0.04, SAME = 0.05, FOUND = 0.5, MIN_GROUP = 3, MIN_PRUNE = 30;
const rms = (f, c) => Math.sqrt(c.reduce((a, v, i) => a + (f(i / (c.length - 1)) - v) ** 2, 0) / c.length);
const r3 = v => +v.toFixed(3);

// the move: from the first found frame; its length is fitted with the ease (each ease at its best length), so a long soft tail
// is not cut short. curve = progress per frame over that length, ending at 1.
export function fit(T) {
  const fr = T.frames.filter(r => r.score >= FOUND);
  if (fr.length < 3) throw new Error(`only ${fr.length} frames found; check strip.png and the box`);
  const end = fr.at(-1), [W, H] = T.size;
  const left = r => Math.hypot((r.cx - end.cx) * W, (r.cy - end.cy) * H) / H + Math.abs(r.scale - end.scale);
  const d0 = left(fr[0]);
  if (d0 < 0.005) throw new Error('the element does not move in this range');
  const p = fr.map(r => 1 - left(r) / d0);
  const errs = Object.keys(EASE).map(e => {
    let b = [e, Infinity, 0];
    for (let n = 2; n < p.length; n++) {
      const v = Math.sqrt(p.reduce((a, x, i) => a + (EASE[e](Math.min(1, i / n)) - x) ** 2, 0) / p.length);
      if (v < b[1]) b = [e, v, n];
    }
    return [e, r3(b[1]), b[2]];
  }).sort((a, b) => a[1] - b[1]);
  const n = errs[0][2], curve = p.slice(0, n + 1).map(v => r3(v / p[n]));
  return {
    start: fr[0].f, frames: n, from_edge: !!fr[0].edge,
    from: { x: r3(fr[0].cx - end.cx), y: r3(fr[0].cy - end.cy), scale: r3(fr[0].scale / end.scale) },
    overshoot: r3(Math.max(...p)), best: errs[0][0], err: errs[0][1], fits: errs.slice(0, 4).map(([e, v, k]) => `${e} ${v} @${k}f`), curve,
  };
}

// grow, then prune: poor fits that share a shape become a proposed ease; eases no well-fitted move uses get flagged.
export function report(L) {
  const resample = (c, n = 21) => Array.from({ length: n }, (_, i) => { const x = i / (n - 1) * (c.length - 1), k = Math.floor(x); return k >= c.length - 1 ? c.at(-1) : c[k] + (c[k + 1] - c[k]) * (x - k); });
  const poor = L.filter(r => r.err > GOOD).map(r => ({ ...r, s: resample(r.curve) }));
  const dist = (a, b) => Math.sqrt(a.reduce((x, v, i) => x + (v - b[i]) ** 2, 0) / a.length);
  const groups = [], used = new Set();
  for (const r of poor) {
    if (used.has(r.id)) continue;
    const g = poor.filter(o => !used.has(o.id) && dist(r.s, o.s) <= SAME);
    if (g.length >= MIN_GROUP) {
      g.forEach(o => used.add(o.id));
      const mean = r.s.map((_, i) => r3(g.reduce((a, o) => a + o.s[i], 0) / g.length));
      const fr = g.map(o => o.frames).sort((a, b) => a - b);
      groups.push({ moves: g.map(o => o.id), frames: fr[fr.length >> 1], curve: mean });
    }
  }
  const counts = Object.fromEntries(Object.keys(EASE).map(e => [e, L.filter(r => r.err <= GOOD && r.best === e).length]));
  const unused = L.length >= MIN_PRUNE ? Object.keys(counts).filter(e => !counts[e]) : [];
  return { moves: L.length, poor: poor.length, propose: groups, counts, unused };
}

function selfTest() {
  const ok = (c, m) => { if (!c) { console.error('SELFTEST FAIL: ' + m); process.exit(1); } };
  const track = (f, n = 12, lead = 3) => ({ size: [1080, 1920], frames: [
    ...Array.from({ length: lead }, (_, i) => ({ f: i, cx: .1, cy: .1, scale: 1, score: .2 })),
    ...Array.from({ length: n + 6 }, (_, i) => { const p = f(Math.min(1, i / n)); return { f: lead + i, cx: .5, cy: .5 + .2 * (1 - p), scale: 1, score: .9 }; })] });
  for (const e of ['softLand', 'snapSettle', 'glide']) {
    const m = fit(track(EASE[e]));
    ok(m.best === e && m.err <= GOOD, `${e} track fits ${m.best} (${m.err})`);
    ok(m.start === 3 && Math.abs(m.from.y - 0.2) < .01, `${e}: start ${m.start}, from.y ${m.from.y}`);
  }
  const odd = t => t < .5 ? 0.15 * t / .5 : 0.15 + 0.85 * ((t - .5) / .5) ** 0.5;  // a slow start, then a snap: none of the 12
  const L = [1, 2, 3].map(i => ({ id: 'odd' + i, ...fit(track(odd, 10 + i)) }));
  ok(L.every(r => r.err > GOOD), 'odd shape should fit none of the 12');
  const R = report([...L, { id: 'good', ...fit(track(EASE.softLand)) }]);
  ok(R.propose.length === 1 && R.propose[0].moves.length === 3, 'three odd moves become one proposed ease');
  ok(R.counts.softLand === 1 && R.unused.length === 0, 'counts softLand, no pruning under 30 moves');
  let threw = false; try { fit({ size: [1080, 1920], frames: [{ f: 0, cx: .5, cy: .5, scale: 1, score: .1 }] }); } catch { threw = true; }
  ok(threw, 'a lost track must stop');
  console.log('selftest ok: 3 eases recovered from synthetic tracks, an odd shape proposed, a lost track stops');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; };
  const ledger = () => JSON.parse(fs.readFileSync(LEDGER, 'utf8'));
  if (!a.length) selfTest();
  else if (a[0] === '--report') console.log(JSON.stringify(report(ledger()), null, 1));
  else {
    const T = JSON.parse(fs.readFileSync(a[0], 'utf8')), m = fit(T);
    console.log(JSON.stringify({ ...m, curve: m.curve.join(' ') }, null, 1));
    if (m.from_edge) console.log('note: first seen at the frame edge, so the travel is a lower bound');
    const id = opt('--add');
    if (id) {
      const L = ledger();
      if (L.some(r => r.id === id)) { console.error(`id ${id} is already in measured.json`); process.exit(1); }
      const fps = T.fps || 30, t = T.frames.find(r => r.f === m.start)?.t;
      L.push({ id, reel: opt('--reel') || T.clip, t, what: opt('--what') || '', fps: r3(fps), frames: m.frames, from: m.from, from_edge: m.from_edge,
               overshoot: m.overshoot, best: m.best, err: m.err, curve: m.curve, date: new Date().toISOString().slice(0, 10) });
      fs.writeFileSync(LEDGER, JSON.stringify(L, null, 1) + '\n');
      console.log(`added ${id} to measured.json (${L.length} moves). Ease for the step: ${m.err <= GOOD ? m.best : 'ref:' + id}`);
    }
  }
}
