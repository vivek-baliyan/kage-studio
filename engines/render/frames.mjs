#!/usr/bin/env node
// frames.mjs <video.mp4> [channel=thecodeshinobi]: pixel checks HyperFrames' own check can't do, because a 3D shot is
// a <video> clip to it. Samples every 0.5 s and reports by time:
//  - cropped: ink-bright pixels (text, signs) touching the left or right frame edge between the rail and the safe
//    box's bottom. Found 2026-12-15 on idempotency-payouts: the SELLER sign runs off the right edge at ~40 s.
//  - busy caption: in brand.json's caption zone, the background behind the words is not calm (an object's edge, a
//    face of the table, the phone). Text pixels are masked out first; the rest should be one tone.
// Exit 1 when anything is found. The thresholds are knobs, calibrated on that video (calm band spread ~3, busy 11-32).
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [video, channel = 'thecodeshinobi'] = process.argv.slice(2);
if (!video || !fs.existsSync(video)) { console.error('usage: node engines/render/frames.mjs <video.mp4> [channel]'); process.exit(1); }
const brand = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../channels', channel, 'brand.json'), 'utf8'));
const K = 2, W = brand.frame.width / K, H = brand.frame.height / K;   // half scale is plenty and 4x cheaper
const TEXT = 80;        // luma above this is text or a lit sign (ground ~21, karaoke grey 93+, ink 230)
const EDGE_PX = 4, EDGE_MIN = 20;   // an edge strip 8 px wide at full size; fewer bright pixels than this is noise
const SPREAD = 8;       // calm background: 5th to 95th percentile of the non-text pixels within this many levels
const y0 = brand.zones.rail / K, y1 = brand.safe.y1 / K, [c0, c1] = brand.zones.caption.map(v => v / K);
const cx0 = brand.safe.x0 / K, cx1 = brand.safe.x1 / K;

const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', video, '-vf', `fps=2,scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 30 });
const N = raw.length / (W * H), found = [];
for (let n = 0; n < N; n++) {
  const g = raw.subarray(n * W * H, (n + 1) * W * H), at = (n / 2).toFixed(1) + ' s';
  let l = 0, r = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x < EDGE_PX; x++) { if (g[y * W + x] > TEXT) l++; if (g[y * W + W - 1 - x] > TEXT) r++; }
  if (l >= EDGE_MIN || r >= EDGE_MIN) found.push(`${at}  cropped at the ${l >= r ? 'left' : 'right'} edge (${Math.max(l, r)} bright px)`);
  // caption band: drop text pixels and 2 px around them (antialiasing), then measure how much the rest varies
  const bg = [];
  for (let y = c0; y < c1; y++) for (let x = cx0; x < cx1; x++) {
    let text = false;
    for (let dy = -2; dy <= 2 && !text; dy++) for (let dx = -2; dx <= 2; dx++) if (g[(y + dy) * W + x + dx] > TEXT) { text = true; break; }
    if (!text) bg.push(g[y * W + x]);
  }
  if (bg.length < 100) continue;
  bg.sort((a, b) => a - b);
  const spread = bg[Math.floor(bg.length * .95)] - bg[Math.floor(bg.length * .05)];
  if (spread > SPREAD) found.push(`${at}  busy caption background (spread ${spread}, calm is <= ${SPREAD})`);
}
// merge runs of the same finding into ranges so the owner reads shots, not 120 lines
const runs = [], open = {};
for (const f of found) {
  const t = parseFloat(f), what = f.replace(/^\S+ s\s+/, '').replace(/ \(.*/, ''), last = open[what];
  if (last && t - last.t1 <= 1) last.t1 = t; else runs.push(open[what] = { what, t0: t, t1: t });
}
runs.sort((a, b) => a.t0 - b.t0);
console.log(`${N} frames checked (every 0.5 s) · ${runs.length ? runs.length + ' findings' : 'PASS'}`);
for (const r of runs) console.log(`  ${r.t0.toFixed(1)}–${r.t1.toFixed(1)} s  ${r.what}`);
process.exit(runs.length ? 1 : 0);
