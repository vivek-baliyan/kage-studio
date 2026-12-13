#!/usr/bin/env node
// same.mjs <approved.mp4> <new.mp4> [min-mean-ssim=0.999]: does a re-render still match the approved video?
// Run after any change to an engine or a renderer: re-render an approved Short and compare it with its approved video.
// Passes when both have the same frame count, the mean SSIM over all frames is >= min, and no frame differs in content.
// Found on quantum-crack 2026-12-13: the published video has one half-drawn frame (146, 4.87 s) that a mean alone hid.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [a, b, minArg] = process.argv.slice(2), min = Number(minArg ?? 0.999);
if (!a || !b) { console.error('usage: node engines/render/same.mjs <approved.mp4> <new.mp4> [min-mean-ssim=0.999]'); process.exit(1); }
for (const f of [a, b]) if (!fs.existsSync(f)) { console.error(`no such file: ${f}`); process.exit(1); }
const frames = f => Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f]).toString().trim());
const fa = frames(a), fb = frames(b);
const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'same-')), 'ssim.log');
execFileSync('ffmpeg', ['-loglevel', 'error', '-i', a, '-i', b, '-lavfi', `[0:v][1:v]ssim=stats_file=${log.replace(/[\\:']/g, '\\$&')}`, '-f', 'null', '-']);
const rows = fs.readFileSync(log, 'utf8').trim().split('\n').map(l => ({ n: Number(l.match(/n:(\d+)/)[1]), s: Number(l.match(/All:([\d.]+)/)[1]) }));
fs.rmSync(path.dirname(log), { recursive: true, force: true });
const mean = rows.reduce((t, r) => t + r.s, 0) / rows.length, worst = [...rows].sort((x, y) => x.s - y.s).slice(0, 3);
// Broken frames: SSIM can't tell a half-drawn frame from compression (both ~0.88). Pixels that change a lot can:
// compression moves ~0 % of pixels by more than 48 levels, a half-drawn frame moves 10 %+. Check every frame under 0.97.
const gray = (f, n) => execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 64 << 20 });
const broken = [];
for (const r of rows.filter(r => r.s < 0.97).slice(0, 30)) {
  const n = r.n - 1, x = gray(a, n), y = gray(b, n); let big = 0;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 48) big++;
  if (big / x.length > 0.01) broken.push(`frame ${n} (${(n / 30).toFixed(2)} s, ${(100 * big / x.length).toFixed(1)} % of pixels)`);
}
const pass = fa === fb && mean >= min && !broken.length;
console.log(`frames ${fa} vs ${fb}${fa === fb ? '' : ' (DIFFERENT)'} · mean SSIM ${mean.toFixed(5)} (min ${min}) · worst ${worst.map(r => `${r.s.toFixed(3)} at ${((r.n - 1) / 30).toFixed(2)} s`).join(', ')} · ${pass ? 'PASS' : 'FAIL'}`);
if (broken.length) console.log(`frames that differ in content (a half-drawn capture in one of the two, or a real change; look at both):\n  ${broken.join('\n  ')}`);
process.exit(pass ? 0 : 1);
